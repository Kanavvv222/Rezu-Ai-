import type {
  MockInterviewQuestion,
  ResumeData,
  ResumeLayoutSettings,
  ResumeTemplate,
  TrackedApplication,
} from '../types/resume';

export const DEFAULT_LAYOUT: ResumeLayoutSettings = {
  template: 'jakes',
  paperSize: 'a4',
  font: 'serif',
  margin: 'standard',
  divider: 'line',
};

export interface TemplateMeta {
  id: ResumeTemplate;
  name: string;
  audience: string;
  category: Exclude<import('../types/resume').TemplateCategory, 'All'>;
  description: string;
  defaultFont: 'sans' | 'serif';
  recommendedFor: string;
  badge?: string;
}

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'jakes',
    name: "Jake's Resume",
    audience: 'Software · Tech · IIT/NIT',
    category: 'Tech / Software',
    description: 'Tight single-column engineering classic with crisp horizontal rules and right-aligned dates.',
    defaultFont: 'serif',
    recommendedFor: 'SDE, Data, ML, Campus Placements',
    badge: 'Most Popular',
  },
  {
    id: 'harvard',
    name: 'Harvard',
    audience: 'Finance · MBA · Consulting',
    category: 'Finance / MBA',
    description: 'Centered serif header with disciplined academic hierarchy trusted by IIMs and Big 4.',
    defaultFont: 'serif',
    recommendedFor: 'IB, Consulting, Product Strategy',
    badge: 'Classic',
  },
  {
    id: 'simple',
    name: 'Simple',
    audience: 'Universal · Fresher-Safe',
    category: 'Freshers / Campus',
    description: 'Uncluttered left-aligned hierarchy built to pass every legacy and enterprise ATS.',
    defaultFont: 'sans',
    recommendedFor: 'TCS, Infosys, MNCs, Freshers',
  },
  {
    id: 'modern',
    name: 'Modern',
    audience: 'Product · Design · Startups',
    category: 'Creative',
    description: 'Refined deep-blue rule accents paired with generous white space and clear scannability.',
    defaultFont: 'sans',
    recommendedFor: 'Razorpay, Swiggy, Flipkart, SaaS',
  },
  {
    id: 'compact',
    name: 'Compact',
    audience: '1-Page Rule · High Density',
    category: 'Tech / Software',
    description: 'Tightened vertical rhythm fitting 3–5 years of experience cleanly onto one A4 or Letter page.',
    defaultFont: 'sans',
    recommendedFor: 'Mid-Level Engineers, Operations',
  },
  {
    id: 'bold',
    name: 'Bold',
    audience: 'Growth · Marketing · Brand',
    category: 'Creative',
    description: 'Strong dark typographic masthead and crisp section bars built to stand out without breaking ATS.',
    defaultFont: 'sans',
    recommendedFor: 'PM, Growth, Design Leads, Founding Roles',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    audience: 'Campus · Research · Clean',
    category: 'Freshers / Campus',
    description: 'Zero-noise Swiss layout with balanced line height and understated typographic hierarchy.',
    defaultFont: 'sans',
    recommendedFor: 'Graduates, Analysts, Academic CVs',
  },
  {
    id: 'accent',
    name: 'Accent',
    audience: 'Product · Strategy · SaaS',
    category: 'Creative',
    description: 'Royal-blue left header rail and tinted skill dividers with 100% linear single-column parsing.',
    defaultFont: 'sans',
    recommendedFor: 'Product Managers, Solutions Architects',
  },
  {
    id: 'neat',
    name: 'Neat',
    audience: 'Consulting · Operations',
    category: 'Finance / MBA',
    description: 'Orderly tabular date alignment with hairline separators designed for rapid 6-second scans.',
    defaultFont: 'serif',
    recommendedFor: 'Deloitte, EY, McKinsey, Business Analysts',
  },
  {
    id: 'executive',
    name: 'Executive',
    audience: 'Lead · Staff · Director',
    category: 'Executive',
    description: 'Authoritative double-ruled serif layout highlighting ownership, scale, and board-level outcomes.',
    defaultFont: 'serif',
    recommendedFor: 'Staff Eng, EM, VP, Principal PM',
    badge: 'Leadership',
  },
];

export type AiIntegrationMode = 'live-api' | 'prompt-handoff' | 'file-export';

export interface AiAppMeta {
  id: import('../types/resume').AiAppId;
  name: string;
  vendor: string;
  tagline: string;
  capability: string;
  integrationMode: AiIntegrationMode;
  modeLabel: string;
  modeNote: string;
  accentBg: string;
  accentText: string;
  launchUrl: string;
  prefillParam?: string;
  exportFileName?: string;
  snippetLabel: string;
}

export const AI_APPS_CATALOG: AiAppMeta[] = [
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google',
    tagline: 'Built-in live AI engine: rewrite bullets, run agent edits, draft referral DMs, cover letters & resignation letters.',
    capability: 'Live Server API',
    integrationMode: 'live-api',
    modeLabel: 'Live API',
    modeNote: 'Runs directly inside this workspace via the server-side Gemini API. Zero copy-paste required.',
    accentBg: 'bg-blue-500/12 border-blue-400/25',
    accentText: 'text-blue-300',
    launchUrl: 'https://gemini.google.com/app',
    snippetLabel: 'Gemini Gem Instruction',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    vendor: 'OpenAI',
    tagline: 'Launch interactive rewrite sessions & STAR mock interviews with your real resume and JD pre-filled.',
    capability: 'Pre-filled Launch',
    integrationMode: 'prompt-handoff',
    modeLabel: 'Prompt Handoff',
    modeNote: 'OpenAI consumer accounts do not offer third-party OAuth sync. Clicking Launch opens ChatGPT with your prompt pre-filled and copied to clipboard.',
    accentBg: 'bg-emerald-500/12 border-emerald-400/25',
    accentText: 'text-emerald-300',
    launchUrl: 'https://chatgpt.com/',
    prefillParam: 'q',
    snippetLabel: 'Pre-filled ChatGPT Prompt',
  },
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    tagline: 'Nuanced executive prose, cover letters & bullet critiques launched straight into a new Claude chat.',
    capability: 'Pre-filled Launch',
    integrationMode: 'prompt-handoff',
    modeLabel: 'Prompt Handoff',
    modeNote: 'Anthropic consumer accounts do not offer third-party OAuth sync. Clicking Launch opens Claude with your prompt pre-filled and copied to clipboard.',
    accentBg: 'bg-orange-500/12 border-orange-400/25',
    accentText: 'text-orange-300',
    launchUrl: 'https://claude.ai/new',
    prefillParam: 'q',
    snippetLabel: 'Pre-filled Claude Prompt',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    vendor: 'Perplexity AI',
    tagline: 'Live company research, hiring priorities & outreach angles launched straight into Perplexity search.',
    capability: 'Pre-filled Search',
    integrationMode: 'prompt-handoff',
    modeLabel: 'Prompt Handoff',
    modeNote: 'Perplexity consumer accounts do not offer third-party OAuth sync. Clicking Launch opens Perplexity with your research prompt pre-filled.',
    accentBg: 'bg-cyan-500/12 border-cyan-400/25',
    accentText: 'text-cyan-300',
    launchUrl: 'https://www.perplexity.ai/search',
    prefillParam: 'q',
    snippetLabel: 'Pre-filled Perplexity Query',
  },
  {
    id: 'notebooklm',
    name: 'NotebookLM',
    vendor: 'Google Labs',
    tagline: 'Download a clean Markdown source bundle of your resume + JD to upload into NotebookLM for study briefings.',
    capability: 'Markdown Export',
    integrationMode: 'file-export',
    modeLabel: 'File Export',
    modeNote: 'NotebookLM has no public upload API. Download the clean .md bundle below and add it as a source inside your NotebookLM notebook.',
    accentBg: 'bg-indigo-500/12 border-indigo-400/25',
    accentText: 'text-indigo-300',
    launchUrl: 'https://notebooklm.google.com/',
    exportFileName: 'resume-source-bundle.md',
    snippetLabel: 'NotebookLM Source Bundle (.md)',
  },
  {
    id: 'cursor',
    name: 'Cursor / Codex',
    vendor: 'Anysphere / OpenAI',
    tagline: 'Download a real .cursor/rules/resume.mdc file so your coding agent edits LaTeX or Markdown resumes accurately.',
    capability: 'Rule File Export',
    integrationMode: 'file-export',
    modeLabel: 'File Export',
    modeNote: 'Download this real Cursor rule file and drop it into .cursor/rules/ in your local resume repo.',
    accentBg: 'bg-slate-500/15 border-white/15',
    accentText: 'text-slate-200',
    launchUrl: 'https://cursor.com/',
    exportFileName: 'resume.mdc',
    snippetLabel: 'Real .cursor/rules/resume.mdc',
  },
];

export const TARGET_COMPANIES = [
  'TCS',
  'Infosys',
  'Zoho',
  'Razorpay',
  'Flipkart',
  'Swiggy',
  'Google',
  'Microsoft',
  'Amazon',
  'Deloitte',
];

export const DEFAULT_WORKSPACE_RESUME: ResumeData = {
  experienceLevel: 'experienced',
  contact: {
    fullName: 'Kabir Mehta',
    phone: '+91 98451 62084',
    email: 'kabir.mehta@outlook.in',
    linkedin: 'linkedin.com/in/kabirmehta-eng',
    portfolio: 'github.com/kabirmehta',
    location: 'Bengaluru, India',
  },
  summary:
    'Backend & Platform Engineer with 3 years of experience building UPI payment APIs and merchant settlement systems in TypeScript, Node.js, and PostgreSQL. Focused on low-latency queries, reliability under peak festival traffic, and clean API contracts.',
  skills: {
    technical: 'TypeScript, Node.js, Python, Go, PostgreSQL, Redis, REST APIs, Microservices, System Design, Unit Testing',
    tools: 'Docker, AWS (EC2, RDS, S3), Git, GitHub Actions, Datadog, Postman, Jira, Linux',
    soft: 'Cross-functional Collaboration, Code Reviews, Technical Documentation',
  },
  experience: [
    {
      id: 'exp-km-1',
      role: 'Software Development Engineer II',
      company: 'Meridian Pay',
      location: 'Bengaluru, India',
      duration: 'Jun 2024 – Present',
      type: 'full-time',
      bullets: [
        'Architected idempotent UPI webhook retry queues using Redis and PostgreSQL, reducing reconciliation escalations by 41% across 180K daily settlements.',
        'Worked on the merchant KYC dashboard APIs and helped cut average verification turnaround from 48 hours to 13 hours.',
        'Mentored 2 junior engineers through weekly design reviews and authored automated contract smoke tests in GitHub Actions.',
      ],
    },
    {
      id: 'exp-km-2',
      role: 'Software Engineer',
      company: 'Kora Labs',
      location: 'Hyderabad, India',
      duration: 'Jul 2022 – May 2024',
      type: 'full-time',
      bullets: [
        'Built GST-compliant invoicing APIs serving 240+ Indian SME merchants processing ₹14 Cr in monthly volume.',
        'Optimised slow PostgreSQL ledger queries with composite partial indexes, lowering p95 report latency from 6.4s to 1.2s.',
        'Responsible for migrating staging deployments to Docker containers for the payments squad.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-km-1',
      title: 'OpenAPI Contract Guard',
      techStack: 'TypeScript, Node.js, GitHub Actions',
      duration: '2025',
      link: 'github.com/kabirmehta/openapi-guard',
      bullets: [
        'Shipped an open-source CLI utility that flags breaking API response diffs in pull requests; adopted by 340+ developers.',
      ],
    },
    {
      id: 'proj-km-2',
      title: 'Campus Placement Eligibility Engine',
      techStack: 'React, Express, PostgreSQL',
      duration: '2022',
      link: 'github.com/kabirmehta/tnp-engine',
      bullets: [
        'Developed a placement tracking portal for 420 students at NIT Surathkal supporting CGPA cutoffs and automated shortlist exports.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-km-1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'National Institute of Technology Karnataka (NIT Surathkal)',
      location: 'Surathkal, India',
      year: '2018 – 2022',
      score: 'CGPA: 8.42 / 10',
    },
    {
      id: 'edu-km-2',
      degree: 'Senior Secondary (Class XII, CBSE)',
      institution: 'Delhi Public School, R.K. Puram',
      location: 'New Delhi, India',
      year: '2018',
      score: '94.6%',
    },
  ],
  certifications: [
    {
      id: 'cert-km-1',
      title: 'AWS Certified Solutions Architect – Associate',
      issuer: 'Amazon Web Services',
      year: '2025',
    },
    {
      id: 'cert-km-2',
      title: 'Database Management Systems (Elite Gold)',
      issuer: 'NPTEL — IIT Kharagpur',
      year: '2021',
    },
  ],
  indianMeta: {
    hasPhoto: false,
    dateOfBirth: '',
    fathersName: '',
    maritalStatus: '',
    fullStreetAddress: '',
    declarationText: '',
  },
};

export const SAMPLE_RAZORPAY_JD = `Software Development Engineer II — Payments Platform (Razorpay)
Location: Bengaluru, India (Hybrid)

About the Role:
We are looking for backend engineers to build reliable, high-throughput payment settlement and reconciliation APIs serving millions of Indian merchants.

Key Responsibilities:
- Design and maintain scalable REST APIs and Microservices using Node.js, Go, or Python.
- Work closely with PostgreSQL, Redis, and Kafka to ensure idempotent transaction processing.
- Monitor production latency and uptime using Datadog and Sentry; write thorough Unit Testing suites.
- Implement CI/CD pipelines via Docker, Kubernetes, and AWS.
- Collaborate with Product Analytics and Stakeholder Management teams during peak sale events.

Requirements:
- 2–4 years building production distributed systems and System Design experience.
- Strong command of Data Structures, Algorithms, SQL optimization, and Code Reviews.`;

export const SAMPLE_INDIAN_REDFLAG_TEXT = `RAHUL VERMA
[Passport Size Photo Attached]
Email: rahul.verma99@gmail.com | Phone: +91 98110 44321
Flat No. 402, Shanti Residency, Sector 62, Noida, Uttar Pradesh - 201301
Date of Birth: 14/08/2001 | Father's Name: Mr. Suresh Verma | Marital Status: Unmarried

CAREER OBJECTIVE
I am a dynamic and hardworking self-starter looking for a challenging opportunity where I can utilize my good communication skills.

SKILLS
Java, SQL, HTML, CSS, MS Office, Basics of Python

EXPERIENCE
Software Intern — Local Web Agency (3 months)
- I worked on various websites and helped the senior developer fix bugs.
- Responsible for testing web pages and updating content.
- Participated in team meetings.

EDUCATION
B.Tech Computer Science — AKTU University (2023) — 74.2%

DECLARATION
I hereby declare that all the information furnished above is true to the best of my knowledge and belief.
Place: Noida | Date: 12/12/2026`;

export const INITIAL_TRACKED_APPLICATIONS: TrackedApplication[] = [
  {
    id: 'app-1',
    company: 'Razorpay',
    role: 'SDE II — Payments Platform',
    location: 'Bengaluru',
    portal: 'LinkedIn',
    stage: 'Referral Sent',
    resumeVersion: 'Kabir Mehta — Razorpay Payments v3 (Jakes A4)',
    appliedDate: '24 Dec 2026',
    ctcRange: '₹28–36 LPA',
    notes: 'Referred by senior engineer from NITK alumni group.',
  },
  {
    id: 'app-2',
    company: 'Swiggy',
    role: 'Backend Engineer — Order State',
    location: 'Bengaluru',
    portal: 'Naukri',
    stage: 'OA / Assignment',
    resumeVersion: 'Kabir Mehta — Backend Core (Jakes A4)',
    appliedDate: '21 Dec 2026',
    ctcRange: '₹24–32 LPA',
    notes: '90-min HackerRank SQL + DSA link due Sunday.',
  },
  {
    id: 'app-3',
    company: 'Deloitte USI',
    role: 'Technology Analyst',
    location: 'Hyderabad',
    portal: 'Company Portal',
    stage: 'Interview',
    resumeVersion: 'Kabir Mehta — Consulting Tech (Harvard A4)',
    appliedDate: '17 Dec 2026',
    ctcRange: '₹18–22 LPA',
    notes: 'Round 2 system architecture + stakeholder round scheduled.',
  },
  {
    id: 'app-4',
    company: 'Zoho',
    role: 'Member Technical Staff',
    location: 'Chennai',
    portal: 'Company Portal',
    stage: 'Applied',
    resumeVersion: 'Kabir Mehta — Backend Core (Simple A4)',
    appliedDate: '26 Dec 2026',
    ctcRange: '₹14–20 LPA',
    notes: 'Submitted clean single-column A4 PDF without photo.',
  },
  {
    id: 'app-5',
    company: 'Flipkart',
    role: 'SDE II — Supply Chain',
    location: 'Bengaluru',
    portal: 'Unstop',
    stage: 'Offer',
    resumeVersion: 'Kabir Mehta — Distributed Systems (Jakes A4)',
    appliedDate: '04 Dec 2026',
    ctcRange: '₹32 LPA + ESOPs',
    notes: 'HR verbal confirmation received; reviewing notice buyout clause.',
  },
];

export const INITIAL_MOCK_QUESTIONS: MockInterviewQuestion[] = [
  {
    id: 'q-1',
    category: 'Project Deep Dive',
    question:
      'Walk me through your idempotent UPI webhook retry queue at Meridian Pay. How did you handle duplicate callbacks under peak traffic?',
    intent: 'Tests distributed reliability, exact edge-case handling, and truthfulness of resume metrics.',
  },
  {
    id: 'q-2',
    category: 'Technical',
    question:
      'Your resume mentions cutting PostgreSQL ledger query p95 latency from 6.4s to 1.2s using composite partial indexes. How did you choose column order and validate the plan?',
    intent: 'Verifies SQL depth (EXPLAIN ANALYZE, selectivity, index bloat trade-offs).',
  },
  {
    id: 'q-3',
    category: 'Behavioral',
    question:
      'Tell me about a time a production deployment or API contract change broke downstream consumers. How did you resolve it and prevent repeats?',
    intent: 'Evaluates STAR structure, accountability, and communication under pressure.',
  },
  {
    id: 'q-4',
    category: 'Role Fit',
    question:
      'Why are you exploring payments platform roles at this stage, and how are you navigating your current notice period?',
    intent: 'Assesses role conviction, career coherence, and India notice-period readiness.',
  },
];

export interface PricingTier {
  id: 'free';
  name: string;
  tagline: string;
  priceLabel: string;
  ctaLabel: string;
  badge?: string;
  highlights: string[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free — All Core & Plus Features',
    tagline: 'Everything up through our former Plus tier is completely free. No subscriptions, no credit card, no paywalls.',
    priceLabel: '₹0',
    badge: '100% Free',
    ctaLabel: 'Start Building Free',
    highlights: [
      'Up to 5 Active Resumes & 25 Saved Snapshots',
      'Unlimited watermark-free Vector PDF & Word (.DOCX) exports',
      'Full 23-Metric ATS Score & Indian Biodata Red-Flag Audit',
      'Instant .DOCX / .TXT / Sample CV scanning + PDF scan',
      'Full Job Description (JD) Keyword Matcher',
      'AI Bullet & Summary Writer + Resignation Letter Writer',
      "All Core Templates (Simple, Modern, Harvard, Jake's, Bold, Minimalist, Accent, Neat, Compact, Executive)",
      'Use AI hub (Live Gemini + pre-filled ChatGPT / Claude / Perplexity launches & file exports)',
      'Check with Reddit auto-anonymizer & formatted post builder',
    ],
  },
];

export interface RoadmapItem {
  title: string;
  detail: string;
}

export const FUTURE_ROADMAP_ITEMS: RoadmapItem[] = [
  {
    title: 'Multi-Version Resume Manager',
    detail: 'Unlimited tailored role variants, side-by-side diffs, and Google Drive export.',
  },
  {
    title: 'Application Tracker',
    detail: 'Kanban & table tracker to follow referrals, OAs, interviews, and offers.',
  },
  {
    title: 'Expanded Outreach Suite',
    detail: 'Saved cold email & referral DM sequences tuned to each company and role.',
  },
  {
    title: 'Optional Human Review',
    detail: 'On-demand line-by-line feedback from experienced recruiters when you want a second pair of eyes.',
  },
];

export interface ComparisonGroup {
  group: string;
  rows: Array<{
    feature: string;
    included: string;
    later: string;
  }>;
}

export const PRICING_COMPARISON_MATRIX: ComparisonGroup[] = [
  {
    group: 'Usage & Cloud Sync',
    rows: [
      { feature: 'Active Resumes', included: 'Up to 5', later: 'Unlimited' },
      { feature: 'Saved Resume Snapshots', included: 'Up to 25', later: 'Unlimited' },
      { feature: 'Google Sign-In & Cloud Save', included: 'Included', later: 'Team / Mentor Sharing' },
      { feature: '1-Page Guide (A4 / US Letter)', included: 'Included', later: 'Multi-page control' },
    ],
  },
  {
    group: 'ATS Scoring & Checks',
    rows: [
      { feature: 'ATS Readiness Score (5 Pillars)', included: 'Full 23-Metric', later: 'Industry Benchmarks' },
      { feature: 'Indian ATS Red-Flag Detector', included: 'Full Audit + 1-Click Fix', later: 'Full Audit + History' },
      { feature: 'Job Description Keyword Matcher', included: 'Full (Instant + AI)', later: 'Saved JD Library' },
    ],
  },
  {
    group: 'AI Tools & Exports',
    rows: [
      { feature: 'AI Bullet & Summary Writer', included: 'Included', later: 'Tone Presets' },
      { feature: 'AI Resignation Letter (30/60/90-day)', included: 'Included', later: 'HR Follow-up Drafts' },
      { feature: 'Watermark-Free Vector PDF', included: 'Unlimited', later: 'Unlimited' },
      { feature: 'Microsoft Word (.DOCX)', included: 'Unlimited', later: 'Unlimited' },
      { feature: 'Google Drive Export', included: '—', later: 'Planned' },
    ],
  },
  {
    group: 'Templates & Community',
    rows: [
      { feature: 'Core Resume Templates (10 Layouts)', included: 'Included', later: 'Custom Themes' },
      { feature: 'Use AI Hub (Gemini + Handoffs)', included: 'Included', later: 'More Direct APIs' },
      { feature: 'Reddit Auto-Anonymizer & Builder', included: 'Included', later: 'Saved Critique Notes' },
    ],
  },
  {
    group: 'Future Additions',
    rows: [
      { feature: 'Application Tracker (Kanban / Table)', included: '—', later: 'Planned' },
      { feature: 'Human Expert Resume Review', included: '—', later: 'Optional Add-on' },
    ],
  },
];

export const PRICING_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Is ResuAi really free with no subscription?',
    a: 'Yes. Every subscription, Pro tier, and Lifetime payment has been removed. Everything up through our former Plus plan is free to use with no credit card and no recurring charges.',
  },
  {
    q: 'Are PDF and Word (.DOCX) exports completely watermark-free?',
    a: 'Yes. Every PDF download uses true selectable vector text with linear single-column reading order and zero watermarks. Both A4 (India) and US Letter sizes are supported for PDF and .DOCX exports.',
  },
  {
    q: 'Do I need an account to scan or build a resume?',
    a: 'No. You can scan resumes, remove red flags, edit templates, and download PDF or Word files right away without signing in. Sign in with Google only if you want to save snapshots and sync across devices.',
  },
  {
    q: 'Does ResuAi handle CGPA / 10, percentages, and Indian notice-period letters?',
    a: 'Yes. Education fields natively support CGPA / 10, Class X/XII percentages, and 4.0 GPA scales. You can also draft formal 30, 60, or 90-day notice-period resignation letters directly inside Use AI.',
  },
  {
    q: 'What features are planned for later?',
    a: 'We are leaving clean room to grow later — items like an Application Tracker, multi-version resume diffs, Google Drive exports, and optional on-demand human reviews may be added in future updates without taking away the free core workspace.',
  },
];
