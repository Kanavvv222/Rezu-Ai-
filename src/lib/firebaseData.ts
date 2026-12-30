import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AiAppConnectionState,
  AiAppId,
  AuthUser,
  PaperSize,
  PlanId,
  ResumeData,
  ResumeLayoutSettings,
  SavedResume,
} from '../types/resume';
import { DEFAULT_LAYOUT } from './editorialData';
import type { CountryCode } from './pricing';
import { isValidCountryCode } from './pricing';
import { DEFAULT_AI_SYNC_MAP } from './auth';
import { OperationType, db, handleFirestoreError } from './firebase';

export function sanitizeAvatarInitials(name: string): string {
  const cleaned = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.replace(/[^A-Za-z0-9]/g, '')[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 4);
  return /^[A-Za-z0-9]{1,4}$/.test(cleaned) ? cleaned : 'RA';
}

function clampStr(value: unknown, max: number): string {
  return String(value ?? '').slice(0, max);
}

export function sanitizeLayoutForCloud(layout: ResumeLayoutSettings): ResumeLayoutSettings {
  const validTemplates = new Set([
    'jakes', 'harvard', 'simple', 'modern', 'compact',
    'bold', 'minimalist', 'accent', 'neat', 'executive',
  ]);
  return {
    template: validTemplates.has(layout.template) ? layout.template : DEFAULT_LAYOUT.template,
    paperSize: layout.paperSize === 'letter' ? 'letter' : 'a4',
    font: layout.font === 'sans' ? 'sans' : 'serif',
    margin:
      layout.margin === 'compact' || layout.margin === 'relaxed'
        ? layout.margin
        : 'standard',
    divider:
      layout.divider === 'double' || layout.divider === 'none'
        ? layout.divider
        : 'line',
  };
}

export function sanitizeResumeForCloud(data: ResumeData): ResumeData {
  const sanitized: ResumeData = {
    experienceLevel: data.experienceLevel === 'fresher' ? 'fresher' : 'experienced',
    contact: {
      fullName: clampStr(data.contact?.fullName, 140),
      phone: clampStr(data.contact?.phone, 40),
      email: clampStr(data.contact?.email, 254),
      linkedin: clampStr(data.contact?.linkedin, 300),
      portfolio: clampStr(data.contact?.portfolio, 300),
      location: clampStr(data.contact?.location, 160),
    },
    summary: clampStr(data.summary, 2000),
    skills: {
      technical: clampStr(data.skills?.technical, 2000),
      tools: clampStr(data.skills?.tools, 2000),
      soft: clampStr(data.skills?.soft, 2000),
    },
    experience: (data.experience || []).slice(0, 20).map((exp) => ({
      id: clampStr(exp.id, 80),
      role: clampStr(exp.role, 160),
      company: clampStr(exp.company, 160),
      location: clampStr(exp.location, 140),
      duration: clampStr(exp.duration, 100),
      type:
        exp.type === 'internship' || exp.type === 'freelance'
          ? exp.type
          : 'full-time',
      bullets: (exp.bullets || []).slice(0, 12).map((b) => clampStr(b, 600)),
    })),
    projects: (data.projects || []).slice(0, 20).map((p) => ({
      id: clampStr(p.id, 80),
      title: clampStr(p.title, 160),
      techStack: clampStr(p.techStack, 240),
      duration: clampStr(p.duration, 100),
      link: clampStr(p.link, 300),
      bullets: (p.bullets || []).slice(0, 10).map((b) => clampStr(b, 600)),
    })),
    education: (data.education || []).slice(0, 12).map((ed) => ({
      id: clampStr(ed.id, 80),
      degree: clampStr(ed.degree, 160),
      institution: clampStr(ed.institution, 200),
      location: clampStr(ed.location, 140),
      year: clampStr(ed.year, 60),
      score: clampStr(ed.score, 60),
    })),
    certifications: (data.certifications || []).slice(0, 20).map((c) => ({
      id: clampStr(c.id, 80),
      title: clampStr(c.title, 180),
      issuer: clampStr(c.issuer, 160),
      year: clampStr(c.year, 40),
    })),
  };

  if (data.indianMeta) {
    sanitized.indianMeta = {
      hasPhoto: Boolean(data.indianMeta.hasPhoto),
      dateOfBirth: clampStr(data.indianMeta.dateOfBirth, 40),
      fathersName: clampStr(data.indianMeta.fathersName, 120),
      maritalStatus: clampStr(data.indianMeta.maritalStatus, 40),
      fullStreetAddress: clampStr(data.indianMeta.fullStreetAddress, 300),
      declarationText: clampStr(data.indianMeta.declarationText, 500),
    };
  }

  return sanitized;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function ensureUserProfileOnSignIn(
  fbUser: User,
  defaults: {
    countryCode: CountryCode;
    billingCycle: 'monthly' | 'yearly';
  }
): Promise<{ user: AuthUser; countryCode: CountryCode; isNewUser: boolean }> {
  const uid = fbUser.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const fallbackName = clampStr(
    fbUser.displayName?.trim() || fbUser.email?.split('@')[0]?.replace(/[._-]/g, ' ') || 'User',
    120
  );
  const verifiedEmail = fbUser.email || '';

  if (!existingSnap.exists()) {
    const initials = sanitizeAvatarInitials(fallbackName);
    const defaultCountry: CountryCode = isValidCountryCode(defaults.countryCode)
      ? defaults.countryCode
      : 'IN';
    const defaultPaper: PaperSize =
      defaultCountry === 'US' || defaultCountry === 'CA' ? 'letter' : 'a4';
    const defaultRegion: 'India' | 'Global' = defaultCountry === 'IN' ? 'India' : 'Global';

    const profilePayload: Record<string, unknown> = {
      displayName: fallbackName,
      avatarInitials: initials,
      defaultPaperSize: defaultPaper,
      targetRole: 'Software Engineer / Product Role',
      region: defaultRegion,
      countryCode: defaultCountry,
      billingCycle: defaults.billingCycle,
      plan: 'free',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (fbUser.photoURL && fbUser.photoURL.length <= 1000) {
      profilePayload.photoURL = fbUser.photoURL;
    }

    const privatePayload = {
      email: verifiedEmail.slice(0, 254),
      provider: 'google',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(userRef, profilePayload);
      batch.set(privateRef, privatePayload);
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    return {
      isNewUser: true,
      countryCode: defaultCountry,
      user: {
        id: uid,
        name: fallbackName,
        email: verifiedEmail,
        avatarInitials: initials,
        photoURL: fbUser.photoURL || undefined,
        emailVerified: fbUser.emailVerified,
        provider: 'google',
        defaultPaperSize: defaultPaper,
        targetRole: 'Software Engineer / Product Role',
        region: defaultRegion,
        plan: 'free',
        billingCycle: defaults.billingCycle,
      },
    };
  }

  const data = existingSnap.data() as Record<string, unknown>;
  let privateEmail = verifiedEmail;
  try {
    const privateSnap = await getDoc(privateRef);
    if (privateSnap.exists()) {
      const pData = privateSnap.data() as Record<string, unknown>;
      if (typeof pData.email === 'string' && pData.email) {
        privateEmail = pData.email;
      }
      if (verifiedEmail && pData.email !== verifiedEmail) {
        await updateDoc(privateRef, {
          email: verifiedEmail.slice(0, 254),
          updatedAt: serverTimestamp(),
        });
        privateEmail = verifiedEmail;
      }
    } else if (verifiedEmail) {
      await setDoc(privateRef, {
        email: verifiedEmail.slice(0, 254),
        provider: 'google',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const storedCountry: CountryCode = isValidCountryCode(data.countryCode)
    ? data.countryCode
    : defaults.countryCode;
  const displayName = clampStr(data.displayName || fallbackName, 120);
  const avatarInitials = sanitizeAvatarInitials(String(data.avatarInitials || displayName));
  const photoURL =
    typeof data.photoURL === 'string' && data.photoURL
      ? data.photoURL
      : fbUser.photoURL || undefined;
  const plan =
    data.plan === 'plus' || data.plan === 'pro' || data.plan === 'lifetime'
      ? (data.plan as PlanId)
      : 'free';

  return {
    isNewUser: false,
    countryCode: storedCountry,
    user: {
      id: uid,
      name: displayName,
      email: privateEmail,
      avatarInitials,
      photoURL,
      emailVerified: fbUser.emailVerified,
      provider: 'google',
      defaultPaperSize: data.defaultPaperSize === 'letter' ? 'letter' : 'a4',
      targetRole: clampStr(data.targetRole, 160),
      region: data.region === 'Global' ? 'Global' : 'India',
      plan,
      billingCycle: data.billingCycle === 'monthly' ? 'monthly' : 'yearly',
    },
  };
}

export async function updateUserProfileInCloud(
  uid: string,
  patch: Partial<
    Pick<AuthUser, 'name' | 'defaultPaperSize' | 'targetRole' | 'region' | 'billingCycle'> & {
      countryCode: CountryCode;
    }
  >
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.name !== undefined) {
    const cleanName = clampStr(patch.name.trim() || 'User', 120);
    payload.displayName = cleanName;
    payload.avatarInitials = sanitizeAvatarInitials(cleanName);
  }
  if (patch.defaultPaperSize !== undefined) {
    payload.defaultPaperSize = patch.defaultPaperSize === 'letter' ? 'letter' : 'a4';
  }
  if (patch.targetRole !== undefined) {
    payload.targetRole = clampStr(patch.targetRole, 160);
  }
  if (patch.region !== undefined) {
    payload.region = patch.region === 'Global' ? 'Global' : 'India';
  }
  if (patch.billingCycle !== undefined) {
    payload.billingCycle = patch.billingCycle === 'monthly' ? 'monthly' : 'yearly';
  }
  if (patch.countryCode !== undefined && isValidCountryCode(patch.countryCode)) {
    payload.countryCode = patch.countryCode;
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserSavedResumes(uid: string): Promise<SavedResume[]> {
  const path = `users/${uid}/resumes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'resumes'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list: SavedResume[] = snap.docs.map((d) => {
      const r = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        label: clampStr(r.label || 'Saved Resume', 160),
        updatedAt: toIsoString(r.updatedAt ?? r.createdAt),
        targetRole: clampStr(r.targetRole || 'Target Role', 160),
        score: typeof r.score === 'number' ? Math.round(r.score) : 0,
        jobDescription: clampStr(r.jobDescription, 15000),
        rawPaste: '',
        data: r.data as ResumeData,
        plainText: clampStr(r.plainText, 30000),
        reviewNotes: null,
        layout: r.layout as ResumeLayoutSettings,
      };
    });
    return list.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSavedResumeInCloud(
  uid: string,
  entry: SavedResume
): Promise<void> {
  const path = `users/${uid}/resumes/${entry.id}`;
  const cleanId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `saved_${Date.now()}`;
  const clampedScore = Math.max(0, Math.min(100, Math.round(entry.score ?? 0)));

  const payload = {
    ownerId: uid,
    label: clampStr(entry.label.trim() || 'Untitled Snapshot', 160),
    targetRole: clampStr(entry.targetRole, 160),
    score: clampedScore,
    jobDescription: clampStr(entry.jobDescription, 15000),
    plainText: clampStr(entry.plainText, 30000),
    layout: sanitizeLayoutForCloud(entry.layout ?? DEFAULT_LAYOUT),
    data: sanitizeResumeForCloud(entry.data),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'resumes', cleanId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSavedResumeInCloud(
  uid: string,
  resumeId: string
): Promise<void> {
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'resumes', resumeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadActiveWorkspaceFromCloud(uid: string): Promise<{
  data: ResumeData;
  layout: ResumeLayoutSettings;
  jobDescription: string;
} | null> {
  const path = `users/${uid}/workspace/active`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'workspace', 'active'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      data: raw.data as ResumeData,
      layout: sanitizeLayoutForCloud((raw.layout as ResumeLayoutSettings) ?? DEFAULT_LAYOUT),
      jobDescription: clampStr(raw.jobDescription, 15000),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveActiveWorkspaceToCloud(
  uid: string,
  workspace: {
    data: ResumeData;
    layout: ResumeLayoutSettings;
    jobDescription: string;
  }
): Promise<void> {
  const path = `users/${uid}/workspace/active`;
  const ref = doc(db, 'users', uid, 'workspace', 'active');
  try {
    const existing = await getDoc(ref);
    const body = {
      jobDescription: clampStr(workspace.jobDescription, 15000),
      layout: sanitizeLayoutForCloud(workspace.layout),
      data: sanitizeResumeForCloud(workspace.data),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, body);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...body,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAiSyncFromCloud(
  uid: string
): Promise<Record<AiAppId, AiAppConnectionState> | null> {
  const path = `users/${uid}/aiSync/state`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'aiSync', 'state'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    if (!raw.apps || typeof raw.apps !== 'object') return null;
    return {
      ...DEFAULT_AI_SYNC_MAP,
      ...(raw.apps as Record<AiAppId, AiAppConnectionState>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAiSyncToCloud(
  uid: string,
  apps: Record<AiAppId, AiAppConnectionState>
): Promise<void> {
  const path = `users/${uid}/aiSync/state`;
  const ref = doc(db, 'users', uid, 'aiSync', 'state');
  const allowedKeys: AiAppId[] = [
    'gemini',
    'chatgpt',
    'claude',
    'perplexity',
    'notebooklm',
    'cursor',
  ];
  const filteredApps: Record<string, AiAppConnectionState> = {};
  for (const key of allowedKeys) {
    if (apps[key]) filteredApps[key] = apps[key];
  }
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        apps: filteredApps,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        apps: filteredApps,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
