export type ExperienceLevel = 'fresher' | 'experienced';

export type ResumeTemplate =
  | 'jakes'
  | 'harvard'
  | 'simple'
  | 'modern'
  | 'compact'
  | 'bold'
  | 'minimalist'
  | 'accent'
  | 'neat'
  | 'executive';

export type TemplateCategory =
  | 'All'
  | 'Tech / Software'
  | 'Finance / MBA'
  | 'Freshers / Campus'
  | 'Creative'
  | 'Executive';

export type PaperSize = 'a4' | 'letter';
export type FontChoice = 'sans' | 'serif';
export type MarginChoice = 'compact' | 'standard' | 'relaxed';
export type DividerStyle = 'line' | 'double' | 'none';

export interface ResumeLayoutSettings {
  template: ResumeTemplate;
  paperSize: PaperSize;
  font: FontChoice;
  margin: MarginChoice;
  divider: DividerStyle;
}

export interface ContactInfo {
  fullName: string;
  phone: string;
  email: string;
  linkedin: string;
  portfolio: string;
  location: string;
}

export interface SkillsGroup {
  technical: string;
  tools: string;
  soft: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  duration: string;
  type: 'full-time' | 'internship' | 'freelance';
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  techStack: string;
  duration: string;
  link: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  year: string;
  score: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
}

/** Optional Indian legacy fields — flagged & penalized by the Indian ATS Red-Flag Detector */
export interface IndianLegacyFields {
  hasPhoto: boolean;
  dateOfBirth: string;
  fathersName: string;
  maritalStatus: string;
  fullStreetAddress: string;
  declarationText: string;
}

export interface ResumeData {
  experienceLevel: ExperienceLevel;
  contact: ContactInfo;
  summary: string;
  skills: SkillsGroup;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  indianMeta?: IndianLegacyFields;
}

export interface ReviewNotes {
  toneAndLength: string;
  improvementsApplied: string[];
  jdKeywordsEmphasized: string[];
  missingOrSuggested: string[];
}

export interface JdAnalysisResult {
  roleSummary: string;
  matchedKeywords: string[];
  missingFromResume: string[];
  tailoringTips: string[];
}

export interface SavedResume {
  id: string;
  label: string;
  updatedAt: string;
  targetRole: string;
  score?: number;
  jobDescription: string;
  rawPaste: string;
  data: ResumeData;
  plainText: string;
  reviewNotes: ReviewNotes | null;
  layout?: ResumeLayoutSettings;
  template?: ResumeTemplate;
}

export interface GeneratedResumeResponse {
  structured: ResumeData;
  plainText: string;
  reviewNotes: ReviewNotes;
}

export type AuditPillar =
  | 'Content'
  | 'Format'
  | 'Optimization'
  | 'Best Practices'
  | 'Application Ready';

export interface AuditMetric {
  id: string;
  name: string;
  pillar: AuditPillar;
  status: 'pass' | 'warn' | 'fail';
  score: number;
  maxScore: number;
  detail: string;
  fixHint?: string;
  isIndianFlag?: boolean;
  flaggedLines?: Array<{
    section: string;
    label: string;
    text: string;
    issue: string;
    suggestion: string;
    experienceId?: string;
    projectId?: string;
    bulletIndex?: number;
  }>;
}

export interface FullAuditReport {
  overallScore: number;
  verdict:
    | 'Application Ready'
    | 'Strong — Needs Minor Edits'
    | 'At Risk of Filtering'
    | 'High Rejection Risk';
  pillarScores: Record<AuditPillar, number>;
  metrics: AuditMetric[];
  indianRedFlags: AuditMetric[];
  topFixes: Array<{
    id: string;
    title: string;
    detail: string;
    pillar: AuditPillar;
    impactPoints: number;
    actionType?: 'remove-indian-flags' | 'fix-pronouns' | 'open-builder';
  }>;
  estimatedWordCount: number;
  estimatedPages: number;
}

export interface GuestScanResult {
  fileName: string;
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

export type ApplicationStage =
  | 'Applied'
  | 'Referral Sent'
  | 'OA / Assignment'
  | 'Interview'
  | 'Offer';

export type JobPortal =
  | 'LinkedIn'
  | 'Naukri'
  | 'Unstop'
  | 'Internshala'
  | 'Wellfound'
  | 'Company Portal';

export interface TrackedApplication {
  id: string;
  company: string;
  role: string;
  location: string;
  portal: JobPortal;
  stage: ApplicationStage;
  resumeVersion: string;
  appliedDate: string;
  ctcRange?: string;
  notes?: string;
}

export interface MockInterviewQuestion {
  id: string;
  category: 'Behavioral' | 'Technical' | 'Project Deep Dive' | 'Role Fit';
  question: string;
  intent: string;
}

export interface MockInterviewEvaluation {
  scores: {
    clarity: number;
    starStructure: number;
    confidence: number;
    technicalDepth: number;
  };
  overallScore: number;
  feedback: string;
  improvedAnswerHint: string;
}

export interface MockInterviewTurn {
  question: MockInterviewQuestion;
  answer: string;
  evaluation: MockInterviewEvaluation;
}

export interface RedditPostResult {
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

export type AiAppId =
  | 'chatgpt'
  | 'claude'
  | 'gemini'
  | 'perplexity'
  | 'notebooklm'
  | 'cursor';

export interface AiAppSyncPrefs {
  syncActiveResume: boolean;
  syncTargetJd: boolean;
  syncAtsRules: boolean;
}

export interface AiAppConnectionState {
  connected: boolean;
  lastSyncedAt: string | null;
  prefs: AiAppSyncPrefs;
}

export type PlanId = 'free' | 'plus' | 'pro' | 'lifetime';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarInitials: string;
  photoURL?: string;
  emailVerified?: boolean;
  provider: 'google';
  defaultPaperSize: PaperSize;
  targetRole: string;
  region: 'India' | 'Global';
  plan: PlanId;
  billingCycle: 'monthly' | 'yearly';
}

export type AccountTab = 'profile' | 'resumes' | 'billing' | 'apps';

export type AppRoute =
  | 'home'
  | 'templates'
  | 'pricing'
  | 'use-ai'
  | 'reddit'
  | 'account';
