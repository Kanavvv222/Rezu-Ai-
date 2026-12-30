/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import type {
  AccountTab,
  AiAppConnectionState,
  AiAppId,
  AppRoute,
  AuthUser,
  ResumeData,
  ResumeLayoutSettings,
  SavedResume,
} from './types/resume';
import { createId, formatResumeToPlainText } from './lib/resumeUtils';
import {
  DEFAULT_LAYOUT,
  DEFAULT_WORKSPACE_RESUME,
  SAMPLE_RAZORPAY_JD,
} from './lib/editorialData';
import { run23MetricAudit } from './lib/atsGrader';
import { exportResumeToDocx } from './lib/docxExport';
import {
  loadAiSyncState,
  persistUserProfile,
  saveAiSyncState,
} from './lib/auth';
import { auth } from './lib/firebase';
import {
  createSavedResumeInCloud,
  deleteSavedResumeInCloud,
  ensureUserProfileOnSignIn,
  loadActiveWorkspaceFromCloud,
  loadAiSyncFromCloud,
  loadUserSavedResumes,
  saveActiveWorkspaceToCloud,
  saveAiSyncToCloud,
  updateUserProfileInCloud,
} from './lib/firebaseData';
import {
  guessCountryFromBrowser,
  isValidCountryCode,
  type CountryCode,
} from './lib/pricing';
import { TopNav } from './components/TopNav';
import { HomeOverview } from './components/HomeOverview';
import { TemplatesLibraryView } from './components/TemplatesLibraryView';
import { UseAiSyncHub } from './components/UseAiSyncHub';
import { RedditReviewView } from './components/RedditReviewView';
import { PricingSaaSView } from './components/PricingSaaSView';
import { AccountHubView } from './components/AccountHubView';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { ResumeSheet } from './components/ResumeSheet';

const STORAGE_KEYS = {
  resume: 'resuai_saas_resume_v2',
  layout: 'resuai_saas_layout_v2',
  saved: 'resuai_saas_saved_v2',
  jd: 'resuai_saas_jd_v2',
  country: 'resuai_saas_country_v1',
  theme: 'resuai_theme_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [countryCode, setCountryCode] = useState<CountryCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.country);
      if (isValidCountryCode(saved)) return saved;
    } catch {
      // ignore
    }
    return guessCountryFromBrowser();
  });

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showGoogleAuth, setShowGoogleAuth] = useState(false);
  const cloudHydratedForUidRef = useRef<string | null>(null);
  const lastWorkspaceSigRef = useRef<string>('');
  const lastProfileSigRef = useRef<string>('');
  const lastAiSyncSigRef = useRef<string>('');
  const countryRef = useRef<CountryCode>(countryCode);
  const billingCycleRef = useRef<'monthly' | 'yearly'>(billingCycle);
  countryRef.current = countryCode;
  billingCycleRef.current = billingCycle;

  const [resumeData, setResumeData] = useState<ResumeData>(() =>
    loadJson(STORAGE_KEYS.resume, DEFAULT_WORKSPACE_RESUME)
  );
  const [layout, setLayout] = useState<ResumeLayoutSettings>(() =>
    loadJson(STORAGE_KEYS.layout, DEFAULT_LAYOUT)
  );
  const [savedList, setSavedList] = useState<SavedResume[]>(() =>
    loadJson(STORAGE_KEYS.saved, [])
  );
  const [jobDescription, setJobDescription] = useState<string>(() =>
    loadJson(STORAGE_KEYS.jd, SAMPLE_RAZORPAY_JD)
  );
  const [syncMap, setSyncMap] = useState<Record<AiAppId, AiAppConnectionState>>(() =>
    loadAiSyncState()
  );

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [openEditorNonce, setOpenEditorNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const auditReport = useMemo(() => run23MetricAudit(resumeData), [resumeData]);
  const connectedAiCount = useMemo(
    () => Object.values(syncMap).filter((s) => s.connected).length,
    [syncMap]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.resume, JSON.stringify(resumeData));
    } catch {
      // ignore storage errors
    }
  }, [resumeData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.layout, JSON.stringify(layout));
    } catch {
      // ignore
    }
  }, [layout]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedList));
    } catch {
      // ignore
    }
  }, [savedList]);

  useEffect(() => {
    saveAiSyncState(syncMap);
  }, [syncMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.jd, JSON.stringify(jobDescription));
    } catch {
      // ignore
    }
  }, [jobDescription]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-light', 'theme-dark');
    root.classList.add(theme === 'dark' ? 'theme-dark' : 'theme-light');
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const hydrateCloudForUser = async (uid: string) => {
    try {
      const [cloudResumes, cloudWorkspace, cloudAiSync] = await Promise.all([
        loadUserSavedResumes(uid),
        loadActiveWorkspaceFromCloud(uid),
        loadAiSyncFromCloud(uid),
      ]);
      setSavedList(cloudResumes);
      if (cloudWorkspace) {
        setResumeData(cloudWorkspace.data);
        setLayout(cloudWorkspace.layout);
        setJobDescription(cloudWorkspace.jobDescription);
        lastWorkspaceSigRef.current = JSON.stringify({
          data: cloudWorkspace.data,
          layout: cloudWorkspace.layout,
          jobDescription: cloudWorkspace.jobDescription,
        });
      }
      if (cloudAiSync) {
        setSyncMap(cloudAiSync);
        lastAiSyncSigRef.current = JSON.stringify(cloudAiSync);
      }
      cloudHydratedForUidRef.current = uid;
    } catch {
      // Allow UI to continue smoothly if initial cloud read fails
      cloudHydratedForUidRef.current = uid;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser || !fbUser.emailVerified) {
        setUser(null);
        persistUserProfile(null);
        cloudHydratedForUidRef.current = null;
        setAuthReady(true);
        return;
      }

      if (cloudHydratedForUidRef.current === fbUser.uid) {
        setAuthReady(true);
        return;
      }

      void (async () => {
        try {
          const result = await ensureUserProfileOnSignIn(fbUser, {
            countryCode: countryRef.current,
            billingCycle: billingCycleRef.current,
          });
          setUser(result.user);
          setCountryCode(result.countryCode);
          setBillingCycle(result.user.billingCycle);
          setLayout((prev) => ({ ...prev, paperSize: result.user.defaultPaperSize }));
          lastProfileSigRef.current = JSON.stringify({
            name: result.user.name,
            defaultPaperSize: result.user.defaultPaperSize,
            targetRole: result.user.targetRole,
            region: result.user.region,
            billingCycle: result.user.billingCycle,
            countryCode: result.countryCode,
          });
          await hydrateCloudForUser(fbUser.uid);
        } catch {
          setToast('Signed in, but could not load your cloud profile.');
        } finally {
          setAuthReady(true);
        }
      })();
    });

    return () => unsubscribe();
  }, []);

  // Debounced active workspace sync (skips no-op writes & never writes on keystrokes)
  useEffect(() => {
    const uid = user?.id;
    if (!authReady || !uid || cloudHydratedForUidRef.current !== uid) return;

    const sig = JSON.stringify({ data: resumeData, layout, jobDescription });
    if (sig === lastWorkspaceSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastWorkspaceSigRef.current = sig;
      void saveActiveWorkspaceToCloud(uid, {
        data: resumeData,
        layout,
        jobDescription,
      }).catch(() => {
        lastWorkspaceSigRef.current = '';
      });
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [authReady, user?.id, resumeData, layout, jobDescription]);

  // Debounced AI sync preferences persistence
  useEffect(() => {
    const uid = user?.id;
    if (!authReady || !uid || cloudHydratedForUidRef.current !== uid) return;

    const sig = JSON.stringify(syncMap);
    if (sig === lastAiSyncSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastAiSyncSigRef.current = sig;
      void saveAiSyncToCloud(uid, syncMap).catch(() => {
        lastAiSyncSigRef.current = '';
      });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, user?.id, syncMap]);

  const handleUpdateAiSync = (id: AiAppId, next: AiAppConnectionState) => {
    setSyncMap((prev) => ({ ...prev, [id]: next }));
  };

  const navigate = (route: AppRoute) => {
    if (route === 'account' && !user) {
      setShowGoogleAuth(true);
      return;
    }
    setActiveRoute(route);
  };

  const handleOpenAccountTab = (tab: AccountTab) => {
    setAccountTab(tab);
    if (!user) {
      setShowGoogleAuth(true);
      return;
    }
    setActiveRoute('account');
  };

  const handleAuthenticated = (result: {
    user: AuthUser;
    countryCode: CountryCode;
    isNewUser: boolean;
  }) => {
    setUser(result.user);
    setCountryCode(result.countryCode);
    setBillingCycle(result.user.billingCycle);
    setLayout((prev) => ({ ...prev, paperSize: result.user.defaultPaperSize }));
    lastProfileSigRef.current = JSON.stringify({
      name: result.user.name,
      defaultPaperSize: result.user.defaultPaperSize,
      targetRole: result.user.targetRole,
      region: result.user.region,
      billingCycle: result.user.billingCycle,
      countryCode: result.countryCode,
    });
    void hydrateCloudForUser(result.user.id);
    setToast(
      result.isNewUser
        ? `Account created — welcome, ${result.user.name}!`
        : `Welcome back, ${result.user.name}`
    );
  };

  const handleUpdateUser = (next: AuthUser) => {
    setUser(next);
    setBillingCycle(next.billingCycle);
    if (next.defaultPaperSize !== layout.paperSize) {
      setLayout((prev) => ({ ...prev, paperSize: next.defaultPaperSize }));
    }
    const sig = JSON.stringify({
      name: next.name,
      defaultPaperSize: next.defaultPaperSize,
      targetRole: next.targetRole,
      region: next.region,
      billingCycle: next.billingCycle,
      countryCode,
    });
    if (sig !== lastProfileSigRef.current) {
      lastProfileSigRef.current = sig;
      void updateUserProfileInCloud(next.id, {
        name: next.name,
        defaultPaperSize: next.defaultPaperSize,
        targetRole: next.targetRole,
        region: next.region,
        billingCycle: next.billingCycle,
        countryCode,
      }).catch(() => {
        setToast('Updated locally — cloud save will retry shortly.');
      });
    }
    setToast('Account preferences updated');
  };

  const handleSignOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch {
      // still clear local session state
    }
    persistUserProfile(null);
    cloudHydratedForUidRef.current = null;
    setUser(null);
    if (activeRoute === 'account') setActiveRoute('home');
    setToast('Signed out cleanly');
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleExportDocx = async () => {
    try {
      await exportResumeToDocx(resumeData, layout);
      setToast(`Downloaded ${layout.paperSize.toUpperCase()} .DOCX resume`);
    } catch {
      setToast('Could not generate Word (.DOCX) file');
    }
  };

  const openSaveDialog = () => {
    setSaveLabel(
      `${resumeData.contact.fullName || 'Resume'} — ${layout.template} (${layout.paperSize.toUpperCase()})`
    );
    setShowSaveModal(true);
  };

  const confirmSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const label = saveLabel.trim() || 'Untitled Snapshot';
    const entry: SavedResume = {
      id: createId('saved'),
      label,
      updatedAt: new Date().toISOString(),
      targetRole: resumeData.experience[0]?.role || 'Target Role',
      score: auditReport.overallScore,
      jobDescription,
      rawPaste: '',
      data: resumeData,
      plainText: formatResumeToPlainText(resumeData),
      reviewNotes: null,
      layout,
    };
    setSavedList((prev) => [entry, ...prev]);
    setShowSaveModal(false);
    if (user?.id) {
      void createSavedResumeInCloud(user.id, entry)
        .then(() => {
          setToast(`Saved "${label}" to your Google account`);
        })
        .catch(() => {
          setToast(`Saved "${label}" locally (cloud sync retry needed)`);
        });
    } else {
      setToast(`Saved "${label}"`);
    }
  };

  const handleDeleteSavedResume = (resumeId: string) => {
    setSavedList((prev) => prev.filter((item) => item.id !== resumeId));
    if (user?.id) {
      void deleteSavedResumeInCloud(user.id, resumeId)
        .then(() => {
          setToast('Deleted saved resume snapshot');
        })
        .catch(() => {
          setToast('Removed locally — could not delete from cloud.');
        });
    } else {
      setToast('Deleted saved resume snapshot');
    }
  };

  const handleOpenResumeInBuilder = (item?: SavedResume) => {
    if (item) {
      setResumeData(item.data);
      if (item.layout) setLayout(item.layout);
      setToast(`Loaded "${item.label}"`);
    }
    setActiveRoute('templates');
  };

  const handleOpenScannedResumeInEditor = (parsed: ResumeData, label?: string) => {
    setResumeData(parsed);
    setOpenEditorNonce((n) => n + 1);
    setActiveRoute('templates');
    setToast(
      label
        ? `Loaded "${label}" into Editor & JD — ready to fix`
        : 'Loaded scanned resume into Editor & JD — ready to fix'
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#030614] text-slate-100 lg:h-screen lg:overflow-hidden">
      {/* Persistent Dark Top Navbar */}
      <TopNav
        activeRoute={activeRoute}
        onNavigate={navigate}
        user={user}
        onOpenGoogleAuth={() => setShowGoogleAuth(true)}
        onOpenAccountTab={handleOpenAccountTab}
        onSignOut={() => void handleSignOut()}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Active View Area (NON-SCROLLING desktop app shell) */}
      <main className="no-print min-h-0 flex-1 overflow-y-auto bg-[#030614] lg:overflow-hidden">
        {activeRoute === 'home' && (
          <HomeOverview
            onNavigate={navigate}
            activeAudit={auditReport}
            resumeData={resumeData}
            connectedAiCount={connectedAiCount}
            onOpenResumeInEditor={handleOpenScannedResumeInEditor}
          />
        )}

        {activeRoute === 'templates' && (
          <TemplatesLibraryView
            resumeData={resumeData}
            onResumeChange={setResumeData}
            layout={layout}
            onLayoutChange={setLayout}
            jobDescription={jobDescription}
            onJobDescriptionChange={setJobDescription}
            onExportPdf={handleExportPdf}
            onExportDocx={() => void handleExportDocx()}
            onSaveSnapshot={openSaveDialog}
            overallScore={auditReport.overallScore}
            openEditorNonce={openEditorNonce}
          />
        )}

        {activeRoute === 'use-ai' && (
          <UseAiSyncHub
            resumeData={resumeData}
            jobDescription={jobDescription}
            overallScore={auditReport.overallScore}
            syncMap={syncMap}
            onUpdateSync={handleUpdateAiSync}
            onApplyResumeUpdate={(next, summary) => {
              setResumeData(next);
              setToast(summary);
            }}
          />
        )}

        {activeRoute === 'reddit' && (
          <RedditReviewView
            resumeData={resumeData}
            overallScore={auditReport.overallScore}
          />
        )}

        {activeRoute === 'pricing' && (
          <PricingSaaSView onStartBuilding={() => navigate('templates')} />
        )}

        {activeRoute === 'account' && user && (
          <AccountHubView
            user={user}
            activeTab={accountTab}
            onTabChange={setAccountTab}
            onUpdateUser={handleUpdateUser}
            savedResumes={savedList}
            activeResumeScore={auditReport.overallScore}
            onOpenResumeInBuilder={handleOpenResumeInBuilder}
            onExportPdf={handleExportPdf}
            onNavigate={navigate}
            onDeleteSavedResume={handleDeleteSavedResume}
          />
        )}
      </main>

      {/* Print-Only Vector PDF Target */}
      <div className="print-only-container hidden">
        <ResumeSheet data={resumeData} layout={layout} />
      </div>

      {/* Real Google Sign-In / Sign-Up Modal */}
      <GoogleAuthModal
        open={showGoogleAuth}
        onClose={() => setShowGoogleAuth(false)}
        countryCode={countryCode}
        billingCycle={billingCycle}
        onAuthenticated={handleAuthenticated}
      />

      {/* Save Snapshot Modal */}
      {showSaveModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={confirmSaveSnapshot}
            className="view-fade w-full max-w-md rounded-2xl border border-white/12 bg-[#0B1126] p-6 text-slate-100 shadow-2xl"
          >
            <h2 className="text-[17px] font-bold text-white">Save Resume Snapshot</h2>
            <p className="mt-1 text-[13px] text-slate-400">
              Name this version to access it anytime inside My Account → My Resumes.
            </p>
            <input
              type="text"
              autoFocus
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              className="mt-4 w-full rounded-lg border border-white/15 bg-[#060A18] px-3 py-2.5 text-[13.5px] text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-slate-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#3B82F6] cursor-pointer"
              >
                Save Snapshot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clean Toast Notification */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 rounded-xl border border-blue-400/30 bg-[#0D1530] px-4 py-2.5 text-[12.5px] font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
