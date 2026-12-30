import type { PlanId, ResumeData } from '../types/resume';
import type { CountryCode, PaymentProvider } from './pricing';

export interface BackendStatus {
  aiConfigured: boolean;
  billingConfigured: boolean;
  razorpayConfigured?: boolean;
  stripeConfigured?: boolean;
}

export interface BillingCatalogResponse {
  detectedCountry: CountryCode | null;
  razorpayConfigured: boolean;
  stripeConfigured: boolean;
}

export interface GuestScanApiResponse {
  overallScore: number;
  verdict: string;
  pillars: {
    content: number;
    format: number;
    optimization: number;
    bestPractices: number;
    applicationReady: number;
  };
  topRedFlags: Array<{
    title: string;
    detail: string;
    severity: 'critical' | 'warning';
    impactPoints: number;
  }>;
  indianFlagsDetected: string[];
  extractedSummary: string;
  detectedName: string;
  wordCount: number;
}

export interface JdAnalysisResponse {
  roleSummary: string;
  matchedKeywords: string[];
  missingFromResume: string[];
  tailoringTips: string[];
}

export interface RedditAiResponse {
  title: string;
  flairSuggestion: string;
  bodyMarkdown: string;
  agentMessage: string;
  prePostChecklist: string[];
  sampleComments: Array<{
    authorLabel: string;
    comment: string;
    suggestedReply: string;
  }>;
}

export async function fetchBackendStatus(): Promise<BackendStatus> {
  try {
    const r = await fetch('/api/status');
    if (!r.ok) return { aiConfigured: false, billingConfigured: false };
    return (await r.json()) as BackendStatus;
  } catch {
    return { aiConfigured: false, billingConfigured: false };
  }
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort('timeout'), timeoutMs);
  const onExternalAbort = () => controller.abort('cancelled');
  externalSignal?.addEventListener('abort', onExternalAbort);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      if (externalSignal?.aborted) {
        throw new Error('Scan cancelled.');
      }
      throw new Error('AI request timed out. Using fast local results instead.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function scanResumeWithAi(
  payload: {
    text?: string;
    fileBase64?: string;
    mimeType?: string;
    fileName: string;
  },
  options?: { signal?: AbortSignal; timeoutMs?: number }
): Promise<GuestScanApiResponse> {
  const isPdf = Boolean(payload.fileBase64 && payload.mimeType === 'application/pdf');
  const r = await fetchWithTimeout(
    '/api/resume/scan-guest',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    options?.timeoutMs ?? (isPdf ? 12000 : 8500),
    options?.signal
  );
  const data = (await r.json()) as GuestScanApiResponse & { error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not scan resume with AI.');
  }
  return data;
}

export async function improveBulletWithAi(payload: {
  bullet: string;
  context?: string;
  jobDescription?: string;
}): Promise<{ improved: string; reason: string }> {
  const r = await fetchWithTimeout(
    '/api/resume/improve-bullet',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    10000
  );
  const data = (await r.json()) as { improved: string; reason: string; error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not improve bullet.');
  }
  return data;
}

export async function analyzeJdWithAi(payload: {
  jobDescription: string;
  resumeText: string;
}): Promise<JdAnalysisResponse> {
  const r = await fetchWithTimeout(
    '/api/resume/analyze-jd',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    10000
  );
  const data = (await r.json()) as JdAnalysisResponse & { error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not analyze job description.');
  }
  return data;
}

export async function draftRedditPostWithAi(payload: {
  subreddit: string;
  angle: string;
  anonymize: boolean;
  resumeText: string;
  targetRole: string;
  overallScore: number;
  customNote?: string;
}): Promise<RedditAiResponse> {
  const r = await fetchWithTimeout(
    '/api/resume/reddit-post',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    13000
  );
  const data = (await r.json()) as RedditAiResponse & { error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not draft Reddit post.');
  }
  return data;
}

export interface AgentChatResponse {
  reply: string;
  patchSummary: string;
  shouldApplyUpdate: boolean;
  updatedResume: ResumeData;
}

export async function runAgentChatWithAi(payload: {
  message: string;
  resumeData: ResumeData;
  jobDescription?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<AgentChatResponse> {
  const r = await fetchWithTimeout(
    '/api/resume/agent-chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    18000
  );
  const data = (await r.json()) as AgentChatResponse & { error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not reach Gemini Resume Agent.');
  }
  return data;
}

export type OutreachType =
  | 'referral'
  | 'cover-letter'
  | 'cold-email'
  | 'resignation'
  | 'bullet-rewrite'
  | 'summary-rewrite';

export interface OutreachResponse {
  subject: string;
  body: string;
  wordCount: number;
  tip: string;
}

export async function generateOutreachWithAi(payload: {
  type: OutreachType;
  resumeData: ResumeData;
  jobDescription?: string;
  companyName?: string;
  roleTitle?: string;
  recipientName?: string;
  noticeDays?: number;
  buyoutRequested?: boolean;
  lastWorkingDay?: string;
  managerName?: string;
  tone?: string;
}): Promise<OutreachResponse> {
  const r = await fetchWithTimeout(
    '/api/resume/outreach',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    15000
  );
  const data = (await r.json()) as OutreachResponse & { error?: string };
  if (!r.ok) {
    throw new Error(data?.error || 'Could not generate draft with Gemini.');
  }
  return data;
}

export async function fetchBillingCatalog(): Promise<BillingCatalogResponse> {
  try {
    const r = await fetch('/api/billing/catalog');
    if (!r.ok) {
      return { detectedCountry: null, razorpayConfigured: false, stripeConfigured: false };
    }
    return (await r.json()) as BillingCatalogResponse;
  } catch {
    return { detectedCountry: null, razorpayConfigured: false, stripeConfigured: false };
  }
}

export type BillingOrderResponse =
  | {
      configured: true;
      provider: 'razorpay';
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
      label: string;
      countryCode: CountryCode;
    }
  | {
      configured: true;
      provider: 'stripe';
      sessionId: string;
      checkoutUrl: string;
      amount: number;
      currency: string;
      label: string;
      countryCode: CountryCode;
    }
  | {
      configured: false;
      provider: PaymentProvider;
      currency: string;
      error: string;
    };

export async function createBillingOrder(payload: {
  planId: Exclude<PlanId, 'free'>;
  billingCycle: 'monthly' | 'yearly';
  countryCode: CountryCode;
}): Promise<BillingOrderResponse> {
  const r = await fetch('/api/billing/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (r.status === 503 && data?.configured === false) {
    return {
      configured: false,
      provider: data.provider === 'stripe' ? 'stripe' : 'razorpay',
      currency: String(data.currency || 'INR'),
      error: data.error || 'Billing not configured yet.',
    };
  }
  if (!r.ok) {
    throw new Error(data?.error || 'Could not initiate payment order.');
  }
  return data as BillingOrderResponse;
}

export async function verifyStripeSession(sessionId: string): Promise<{
  verified: boolean;
  planId?: PlanId;
  billingCycle?: 'monthly' | 'yearly';
  countryCode?: CountryCode;
  currency?: string;
  error?: string;
}> {
  const r = await fetch(`/api/billing/verify-stripe-session?session_id=${encodeURIComponent(sessionId)}`);
  const data = await r.json();
  if (!r.ok) {
    return { verified: false, error: data?.error || 'Could not verify payment session.' };
  }
  return data;
}

export function extractLocalKeywords(jd: string, resume: ResumeData): JdAnalysisResponse {
  const knownTerms = [
    'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Go', 'Java', 'C++',
    'React', 'Next.js', 'Express', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
    'Kafka', 'REST APIs', 'GraphQL', 'Microservices', 'System Design',
    'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD', 'GitHub Actions',
    'Unit Testing', 'Datadog', 'Sentry', 'SQL', 'Data Structures', 'Algorithms',
    'Code Reviews', 'Product Analytics', 'Stakeholder Management', 'Linux', 'Git',
  ];
  const jdLower = jd.toLowerCase();
  const resumeText = JSON.stringify(resume).toLowerCase();
  const relevant = knownTerms.filter((t) => jdLower.includes(t.toLowerCase()));
  const matchedKeywords = relevant.filter((t) => resumeText.includes(t.toLowerCase()));
  const missingFromResume = relevant.filter((t) => !resumeText.includes(t.toLowerCase()));

  return {
    roleSummary:
      relevant.length > 0
        ? `Local scan detected ${relevant.length} core technical/role terms in this job description.`
        : 'Paste a detailed job description (skills, tools, responsibilities) to compare against your resume.',
    matchedKeywords,
    missingFromResume,
    tailoringTips: [
      missingFromResume.length > 0
        ? `Only add missing skills (${missingFromResume.slice(0, 3).join(', ')}) if you genuinely have experience with them.`
        : 'Strong keyword overlap — focus on tightening metrics in your top 2 role bullets.',
      'Place the most relevant experience bullet first under your latest role for 6-second recruiter scans.',
      'Keep formatting single-column and save as A4 (India) or US Letter before uploading to portals.',
    ],
  };
}
