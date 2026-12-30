import type {
  AuditMetric,
  AuditPillar,
  FullAuditReport,
  GuestScanResult,
  ResumeData,
} from '../types/resume';
import { countResumeWords, formatResumeToPlainText } from './resumeUtils';

const WEAK_STARTERS = [
  'worked on',
  'helped',
  'assisted',
  'responsible for',
  'involved in',
  'participated in',
  'did',
  'made',
  'handled',
  'tried to',
  'was part of',
  'tasked with',
  'duties included',
  'learned',
  'contributed to',
];

const FILLER_WORDS = [
  'very',
  'various',
  'several',
  'successfully',
  'effectively',
  'etc',
  'good',
  'nice',
  'really',
  'basically',
  'actually',
  'many',
  'some',
  'synergy',
  'rockstar',
  'guru',
  'dynamic',
  'passionate',
  'self-starter',
  'hardworking',
  'go-getter',
  'team player',
];

const PASSIVE_REGEX = /\b(was|were|is|are|been)\s+(responsible|assigned|asked|given|done|made|built|created|used|handled|managed|deployed|tested)\b/i;
const PRONOUN_REGEX = /\b(i|my|me|we|our|myself)\b/i;
const METRIC_REGEX = /(\d+%|\₹\s?\d+|\$\s?\d+|\d+\s?(ms|s|sec|hrs?|hours?|days?|x|k\+|m\+|users?|clients?|requests?|pages?|teams?|students?|records?|orders?|tps|qps|lakh|cr|crore)|\b\d{2,}\b)/i;

const ACTION_VERBS = [
  'built', 'developed', 'engineered', 'designed', 'implemented', 'led', 'managed',
  'automated', 'optimised', 'optimized', 'reduced', 'increased', 'improved',
  'created', 'launched', 'shipped', 'migrated', 'refactored', 'architected',
  'analyzed', 'analysed', 'streamlined', 'deployed', 'integrated', 'resolved',
  'mentored', 'delivered', 'cut', 'raised', 'accelerated', 'standardized',
  'validated', 'authored', 'configured', 'scaled', 'tracked', 'researched',
];

const INDIAN_TEXT_PATTERNS: Array<{ label: string; regex: RegExp; detail: string }> = [
  {
    label: 'Date of Birth / Age',
    regex: /\b(dob|d\.o\.b|date of birth|born on)\b/i,
    detail: 'MNC and global ATS guidelines treat Date of Birth as unnecessary bias risk.',
  },
  {
    label: "Father's / Mother's Name",
    regex: /\b(father'?s?\s*name|s\/o|d\/o|mother'?s?\s*name|parent'?s?\s*name)\b/i,
    detail: "Father's name adds personal clutter and never helps screening.",
  },
  {
    label: 'Marital Status / Gender / Nationality',
    regex: /\b(marital\s*status|married|unmarried|single|gender\s*:|religion\s*:|caste)\b/i,
    detail: 'Protected demographic details should be removed from modern resumes.',
  },
  {
    label: 'Bottom Declaration Block',
    regex: /\b(i hereby declare|declaration\s*:|information furnished above is true|place\s*:.*date\s*:)\b/i,
    detail: 'Legacy "Declaration" footers waste critical bottom-of-page space and trigger outdated template penalties.',
  },
  {
    label: 'Full Street Address',
    regex: /\b(flat\s*no|h\.?\s*no|door\s*no|house\s*no|plot\s*no|pin\s*code|pincode|\b\d{6}\b)\b/i,
    detail: 'Use only "City, State, India" — full street addresses and PIN codes are unnecessary privacy risk.',
  },
  {
    label: 'Passport / Aadhar / PAN',
    regex: /\b(aadhaar|aadhar|pan\s*no|passport\s*no)\b/i,
    detail: 'Never place government ID numbers on a job application resume.',
  },
];

interface BulletRef {
  section: 'Experience' | 'Projects';
  label: string;
  text: string;
  experienceId?: string;
  projectId?: string;
  bulletIndex: number;
}

function collectBullets(data: ResumeData): BulletRef[] {
  const refs: BulletRef[] = [];
  data.experience.forEach((exp) => {
    exp.bullets.forEach((b, idx) => {
      if (b.trim()) {
        refs.push({
          section: 'Experience',
          label: `${exp.role || 'Role'} @ ${exp.company || 'Company'}`,
          text: b.trim(),
          experienceId: exp.id,
          bulletIndex: idx,
        });
      }
    });
  });
  data.projects.forEach((proj) => {
    proj.bullets.forEach((b, idx) => {
      if (b.trim()) {
        refs.push({
          section: 'Projects',
          label: proj.title || 'Project',
          text: b.trim(),
          projectId: proj.id,
          bulletIndex: idx,
        });
      }
    });
  });
  return refs;
}

export function run23MetricAudit(data: ResumeData): FullAuditReport {
  const bullets = collectBullets(data);
  const fullText = formatResumeToPlainText(data);
  const wordCount = countResumeWords(data);
  const estimatedPages = wordCount > 680 ? 2 : 1;

  const meta = data.indianMeta;
  const hasAnyLegacyField = Boolean(
    meta?.hasPhoto ||
      meta?.dateOfBirth?.trim() ||
      meta?.fathersName?.trim() ||
      meta?.maritalStatus?.trim() ||
      meta?.fullStreetAddress?.trim() ||
      meta?.declarationText?.trim()
  );

  // Check bullet-level issues
  const weakVerbLines: AuditMetric['flaggedLines'] = [];
  const missingMetricLines: AuditMetric['flaggedLines'] = [];
  const pronounLines: AuditMetric['flaggedLines'] = [];
  const passiveLines: AuditMetric['flaggedLines'] = [];
  const fillerLines: AuditMetric['flaggedLines'] = [];
  const longBulletLines: AuditMetric['flaggedLines'] = [];
  const shortBulletLines: AuditMetric['flaggedLines'] = [];
  const punctuationMissingLines: AuditMetric['flaggedLines'] = [];
  const firstWordCounts: Record<string, number> = {};

  bullets.forEach((ref) => {
    const lower = ref.text.toLowerCase();
    const cleaned = lower.replace(/^(i|we)\s+/, '');
    const firstWord = cleaned.split(/\s+/)[0]?.replace(/[^a-z]/g, '') || '';
    if (firstWord) {
      firstWordCounts[firstWord] = (firstWordCounts[firstWord] || 0) + 1;
    }

    const matchedWeak = WEAK_STARTERS.find((w) => cleaned.startsWith(w));
    if (matchedWeak) {
      weakVerbLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: `Weak opening phrase ("${matchedWeak}")`,
        suggestion: 'Open with a concrete action verb like Built, Optimised, Automated, Designed, or Reduced.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    } else if (firstWord && !ACTION_VERBS.includes(firstWord) && !/ed$/.test(firstWord)) {
      weakVerbLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: `Unfocused opener ("${firstWord}")`,
        suggestion: 'Lead with a past-tense action verb showing direct ownership.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    if (!METRIC_REGEX.test(ref.text)) {
      missingMetricLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: 'No quantified impact (%, ₹, $, latency, scale, or count)',
        suggestion: 'Add truthful scope: users served, turnaround reduced, error rate dropped, or query time saved.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    if (PRONOUN_REGEX.test(ref.text)) {
      pronounLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: 'Contains personal pronoun (I / my / me / we / our)',
        suggestion: 'Remove personal pronouns and start directly with the verb.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    if (PASSIVE_REGEX.test(ref.text)) {
      passiveLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: 'Passive voice weakens ownership',
        suggestion: 'Rewrite into active past tense stating what you built or changed.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    const foundFiller = FILLER_WORDS.find((fw) =>
      new RegExp(`\\b${fw}\\b`, 'i').test(ref.text)
    );
    if (foundFiller) {
      fillerLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: `Filler / buzzword detected ("${foundFiller}")`,
        suggestion: 'Replace vague adjectives with exact tools, constraints, or measurable results.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    const words = ref.text.split(/\s+/).filter(Boolean).length;
    if (words > 28) {
      longBulletLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: `${words} words — exceeds the 2-line scannable target`,
        suggestion: 'Trim to 14–24 words so recruiters scan it in under 2 seconds.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    } else if (words < 9) {
      shortBulletLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: `Only ${words} words — lacks context and outcome`,
        suggestion: 'Add how you did it (stack/method) and the concrete result.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }

    if (!ref.text.endsWith('.')) {
      punctuationMissingLines.push({
        section: ref.section,
        label: ref.label,
        text: ref.text,
        issue: 'Missing trailing period',
        suggestion: 'Keep trailing punctuation consistent across every bullet point.',
        experienceId: ref.experienceId,
        projectId: ref.projectId,
        bulletIndex: ref.bulletIndex,
      });
    }
  });

  const repeatedVerbs = Object.entries(firstWordCounts).filter(
    ([verb, count]) => verb.length > 2 && count >= 3
  );

  const inconsistentPunctuation =
    punctuationMissingLines.length > 0 &&
    punctuationMissingLines.length < bullets.length;

  const hasIndianTextPhoto = Boolean(meta?.hasPhoto);
  const hasDob = Boolean(meta?.dateOfBirth?.trim()) || /\b(dob|date of birth)\b/i.test(fullText);
  const hasFather = Boolean(meta?.fathersName?.trim()) || /\b(father'?s?\s*name|s\/o)\b/i.test(fullText);
  const hasMarital = Boolean(meta?.maritalStatus?.trim()) || /\b(marital\s*status|unmarried|married)\b/i.test(fullText);
  const hasAddress = Boolean(meta?.fullStreetAddress?.trim()) || /\b(flat\s*no|h\.?\s*no|pincode|pin\s*code)\b/i.test(fullText);
  const hasDeclaration =
    Boolean(meta?.declarationText?.trim()) ||
    /\b(i hereby declare|declaration\s*:)\b/i.test(fullText);

  const metrics: AuditMetric[] = [
    // CONTENT (5 metrics, 25 pts)
    {
      id: 'm1-action-verbs',
      name: 'Strong Action Verbs',
      pillar: 'Content',
      status: weakVerbLines.length === 0 ? 'pass' : weakVerbLines.length <= 2 ? 'warn' : 'fail',
      score: Math.max(0, 6 - weakVerbLines.length * 2),
      maxScore: 6,
      detail:
        weakVerbLines.length === 0
          ? 'Every bullet opens with a crisp, ownership-driven action verb.'
          : `${weakVerbLines.length} bullet${weakVerbLines.length === 1 ? '' : 's'} start with weak or unfocused phrasing.`,
      fixHint: 'Replace weak openers like "Worked on" or "Helped" with Built, Reduced, Automated, or Led.',
      flaggedLines: weakVerbLines,
    },
    {
      id: 'm2-quantified-impact',
      name: 'Quantified Impact (₹, $, %, Scale)',
      pillar: 'Content',
      status: missingMetricLines.length === 0 ? 'pass' : missingMetricLines.length <= 2 ? 'warn' : 'fail',
      score: Math.max(0, 6 - Math.floor(missingMetricLines.length * 1.5)),
      maxScore: 6,
      detail:
        missingMetricLines.length === 0
          ? 'All bullets show measurable scope, latency, users, or business outcomes.'
          : `${missingMetricLines.length} of ${bullets.length} bullets lack a number, percentage, or concrete scale.`,
      fixHint: 'Add truthful counts (users, latency ms, ₹ saved, % drop, team size).',
      flaggedLines: missingMetricLines,
    },
    {
      id: 'm3-no-pronouns',
      name: 'Zero Personal Pronouns',
      pillar: 'Content',
      status: pronounLines.length === 0 ? 'pass' : 'fail',
      score: pronounLines.length === 0 ? 4 : Math.max(0, 4 - pronounLines.length * 2),
      maxScore: 4,
      detail:
        pronounLines.length === 0
          ? 'No first-person pronouns (I, my, me, we, our) found.'
          : `${pronounLines.length} line${pronounLines.length === 1 ? '' : 's'} still use personal pronouns.`,
      fixHint: 'Strip "I", "my", "me", "we" and lead directly with the action.',
      flaggedLines: pronounLines,
    },
    {
      id: 'm4-passive-voice',
      name: 'Active Voice Discipline',
      pillar: 'Content',
      status: passiveLines.length === 0 ? 'pass' : 'warn',
      score: passiveLines.length === 0 ? 5 : Math.max(1, 5 - passiveLines.length * 2),
      maxScore: 5,
      detail:
        passiveLines.length === 0
          ? 'Consistent active past-tense phrasing throughout.'
          : `${passiveLines.length} bullet${passiveLines.length === 1 ? '' : 's'} rely on passive constructions.`,
      flaggedLines: passiveLines,
    },
    {
      id: 'm5-repetitive-verbs',
      name: 'Action Verb Variety',
      pillar: 'Content',
      status: repeatedVerbs.length === 0 ? 'pass' : 'warn',
      score: repeatedVerbs.length === 0 ? 4 : 2,
      maxScore: 4,
      detail:
        repeatedVerbs.length === 0
          ? 'No verb is repeated 3 or more times.'
          : `Overused opener${repeatedVerbs.length > 1 ? 's' : ''}: ${repeatedVerbs.map(([v, c]) => `"${v}" (${c}×)`).join(', ')}.`,
      fixHint: 'Vary verbs across bullets (e.g., pair Built with Architected, Automated, Shipped).',
    },

    // FORMAT (5 metrics, 20 pts)
    {
      id: 'm6-single-column',
      name: 'Single-Column ATS Structure',
      pillar: 'Format',
      status: 'pass',
      score: 5,
      maxScore: 5,
      detail: 'All ResuAi templates compile to clean top-to-bottom linear reading order.',
    },
    {
      id: 'm7-page-length',
      name: '1-Page Rule Compliance',
      pillar: 'Format',
      status:
        data.experienceLevel === 'fresher' && wordCount > 620
          ? 'fail'
          : wordCount > 740
          ? 'warn'
          : 'pass',
      score:
        data.experienceLevel === 'fresher' && wordCount > 620
          ? 2
          : wordCount > 740
          ? 3
          : 5,
      maxScore: 5,
      detail: `${wordCount} words (~${estimatedPages} page${estimatedPages > 1 ? 's' : ''}). Recommended 380–600 words for under 3 years experience.`,
      fixHint: wordCount > 620 ? 'Use AI Agent: "Tighten this to 1 page" or switch to Compact template.' : undefined,
    },
    {
      id: 'm8-bullet-length',
      name: 'Scannable 2-Line Bullet Length',
      pillar: 'Format',
      status:
        longBulletLines.length === 0 && shortBulletLines.length === 0
          ? 'pass'
          : 'warn',
      score: Math.max(1, 4 - longBulletLines.length - shortBulletLines.length),
      maxScore: 4,
      detail:
        longBulletLines.length === 0 && shortBulletLines.length === 0
          ? 'Every bullet sits cleanly in the 9–28 word scannable range.'
          : `${longBulletLines.length} overly long and ${shortBulletLines.length} overly brief bullet(s).`,
      flaggedLines: [...longBulletLines, ...shortBulletLines],
    },
    {
      id: 'm9-punctuation',
      name: 'Punctuation Consistency',
      pillar: 'Format',
      status: inconsistentPunctuation ? 'warn' : 'pass',
      score: inconsistentPunctuation ? 2 : 3,
      maxScore: 3,
      detail: inconsistentPunctuation
        ? 'Some bullets end with periods while others do not.'
        : 'Trailing punctuation is uniform across all entries.',
      flaggedLines: inconsistentPunctuation ? punctuationMissingLines : [],
    },
    {
      id: 'm10-section-order',
      name: 'Standard Section Headings',
      pillar: 'Format',
      status: data.education.length > 0 && (data.experience.length > 0 || data.projects.length > 0) ? 'pass' : 'warn',
      score: data.education.length > 0 && (data.experience.length > 0 || data.projects.length > 0) ? 3 : 1,
      maxScore: 3,
      detail: 'Recognized standard headings (Summary, Experience, Projects, Skills, Education, Certifications).',
    },

    // OPTIMIZATION (4 metrics, 20 pts)
    {
      id: 'm11-filler-words',
      name: 'Zero Buzzwords & Filler',
      pillar: 'Optimization',
      status: fillerLines.length === 0 ? 'pass' : 'warn',
      score: Math.max(0, 5 - fillerLines.length * 2),
      maxScore: 5,
      detail:
        fillerLines.length === 0
          ? 'Clean, concrete wording free of clichés like "synergy" or "rockstar".'
          : `${fillerLines.length} line${fillerLines.length === 1 ? '' : 's'} contain filler or buzzwords.`,
      flaggedLines: fillerLines,
    },
    {
      id: 'm12-skills-grouping',
      name: 'Logical Skills Taxonomy',
      pillar: 'Optimization',
      status: data.skills.technical.trim() && data.skills.tools.trim() ? 'pass' : 'warn',
      score: data.skills.technical.trim() && data.skills.tools.trim() ? 5 : 2,
      maxScore: 5,
      detail:
        data.skills.technical.trim() && data.skills.tools.trim()
          ? 'Technical skills and tools are separated for rapid ATS token extraction.'
          : 'Split skills into Technical Skills and Tools for cleaner parser matching.',
    },
    {
      id: 'm13-summary-density',
      name: 'Targeted Summary Calibration',
      pillar: 'Optimization',
      status:
        data.summary.trim().split(/\s+/).filter(Boolean).length <= 65 &&
        (data.experienceLevel === 'fresher' || data.summary.trim().length > 40)
          ? 'pass'
          : 'warn',
      score:
        data.summary.trim().split(/\s+/).filter(Boolean).length <= 65 &&
        (data.experienceLevel === 'fresher' || data.summary.trim().length > 40)
          ? 5
          : 3,
      maxScore: 5,
      detail: `${data.summary.trim().split(/\s+/).filter(Boolean).length} words. Keep under 3–4 lines (or 1–2 lines for freshers).`,
    },
    {
      id: 'm14-projects-proof',
      name: 'Hands-On Project Coverage',
      pillar: 'Optimization',
      status:
        data.projects.some((p) => p.title.trim() && p.techStack.trim())
          ? 'pass'
          : data.experienceLevel === 'fresher'
          ? 'fail'
          : 'warn',
      score: data.projects.some((p) => p.title.trim() && p.techStack.trim())
        ? 5
        : data.experienceLevel === 'fresher'
        ? 1
        : 3,
      maxScore: 5,
      detail: data.projects.some((p) => p.title.trim() && p.techStack.trim())
        ? `${data.projects.filter((p) => p.title.trim()).length} project(s) include clear tech stacks and outcomes.`
        : 'Add at least 1–2 projects with stack names and GitHub/live links.',
    },

    // BEST PRACTICES — INCLUDES EXCLUSIVE INDIAN ATS RED-FLAG DETECTOR (6 metrics, 20 pts)
    {
      id: 'm15-in-photo',
      name: 'No Profile Photo Attached',
      pillar: 'Best Practices',
      status: hasIndianTextPhoto ? 'fail' : 'pass',
      score: hasIndianTextPhoto ? 0 : 4,
      maxScore: 4,
      isIndianFlag: true,
      detail: hasIndianTextPhoto
        ? 'Photo detected — MNC, startup, and global ATS parsers reject or misread image headers.'
        : 'Clean text-only header with no embedded headshot.',
      fixHint: 'Remove the photo immediately for product MNCs, consulting, and remote roles.',
    },
    {
      id: 'm16-in-dob',
      name: 'No Date of Birth / Age',
      pillar: 'Best Practices',
      status: hasDob ? 'fail' : 'pass',
      score: hasDob ? 0 : 3,
      maxScore: 3,
      isIndianFlag: true,
      detail: hasDob
        ? 'Date of Birth detected — triggers outdated biodata penalties at global recruiters.'
        : 'No DOB or age included.',
    },
    {
      id: 'm17-in-father',
      name: "No Father's / Parent's Name",
      pillar: 'Best Practices',
      status: hasFather ? 'fail' : 'pass',
      score: hasFather ? 0 : 3,
      maxScore: 3,
      isIndianFlag: true,
      detail: hasFather
        ? "Father's name detected — remove personal biodata fields from your CV."
        : "No parent's name present.",
    },
    {
      id: 'm18-in-marital',
      name: 'No Marital Status / Religion',
      pillar: 'Best Practices',
      status: hasMarital ? 'fail' : 'pass',
      score: hasMarital ? 0 : 3,
      maxScore: 3,
      isIndianFlag: true,
      detail: hasMarital
        ? 'Marital status or demographic field detected — violates global anti-bias resume norms.'
        : 'No protected demographic metadata found.',
    },
    {
      id: 'm19-in-address',
      name: 'City-Only Location (No Full Address)',
      pillar: 'Best Practices',
      status: hasAddress ? 'fail' : 'pass',
      score: hasAddress ? 0 : 3,
      maxScore: 3,
      isIndianFlag: true,
      detail: hasAddress
        ? 'Full street address / PIN code detected — keep only "City, India".'
        : 'Location cleanly limited to city/region.',
    },
    {
      id: 'm20-in-declaration',
      name: 'No Bottom "Declaration" Block',
      pillar: 'Best Practices',
      status: hasDeclaration ? 'fail' : 'pass',
      score: hasDeclaration ? 0 : 4,
      maxScore: 4,
      isIndianFlag: true,
      detail: hasDeclaration
        ? '"Declaration" footer detected — wastes valuable line space and signals outdated formatting.'
        : 'No declaration statement at bottom of page.',
    },

    // APPLICATION READY (3 metrics, 15 pts)
    {
      id: 'm21-contact-complete',
      name: 'Complete Contact & Links',
      pillar: 'Application Ready',
      status:
        data.contact.fullName.trim() &&
        data.contact.email.trim() &&
        data.contact.phone.trim() &&
        data.contact.linkedin.trim()
          ? 'pass'
          : 'warn',
      score:
        (data.contact.fullName.trim() ? 1 : 0) +
        (data.contact.email.trim() ? 2 : 0) +
        (data.contact.phone.trim() ? 1 : 0) +
        (data.contact.linkedin.trim() ? 1 : 0) +
        (data.contact.portfolio.trim() ? 1 : 0),
      maxScore: 6,
      detail:
        data.contact.linkedin.trim() && data.contact.portfolio.trim()
          ? 'Name, phone, email, LinkedIn, and GitHub/portfolio are all clickable.'
          : 'Include LinkedIn and GitHub/portfolio links for engineering & product roles.',
    },
    {
      id: 'm22-edu-score',
      name: 'CGPA / Percentage Format Clarity',
      pillar: 'Application Ready',
      status: data.education.some((e) => e.score.trim()) ? 'pass' : 'warn',
      score: data.education.some((e) => e.score.trim()) ? 5 : 2,
      maxScore: 5,
      detail: data.education.some((e) => e.score.trim())
        ? 'Education clearly displays scale (CGPA / 10, %, or 4.0 GPA).'
        : 'Add CGPA / 10 or percentage — frequently screened in Indian campus placements.',
    },
    {
      id: 'm23-certs-proof',
      name: 'Certifications & Credentials',
      pillar: 'Application Ready',
      status: data.certifications.some((c) => c.title.trim()) ? 'pass' : 'warn',
      score: data.certifications.some((c) => c.title.trim()) ? 4 : 2,
      maxScore: 4,
      detail: data.certifications.some((c) => c.title.trim())
        ? `${data.certifications.filter((c) => c.title.trim()).length} verified credential(s) listed (AWS / NPTEL / Coursera / hackathons).`
        : 'Optional: add NPTEL, AWS, Coursera, or hackathon distinctions.',
    },
  ];

  const pillarTotals: Record<AuditPillar, { score: number; max: number }> = {
    Content: { score: 0, max: 0 },
    Format: { score: 0, max: 0 },
    Optimization: { score: 0, max: 0 },
    'Best Practices': { score: 0, max: 0 },
    'Application Ready': { score: 0, max: 0 },
  };

  let totalScore = 0;
  let totalMax = 0;
  metrics.forEach((m) => {
    pillarTotals[m.pillar].score += m.score;
    pillarTotals[m.pillar].max += m.maxScore;
    totalScore += m.score;
    totalMax += m.maxScore;
  });

  const overallScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  const pillarScores: Record<AuditPillar, number> = {
    Content: Math.round((pillarTotals.Content.score / pillarTotals.Content.max) * 100),
    Format: Math.round((pillarTotals.Format.score / pillarTotals.Format.max) * 100),
    Optimization: Math.round((pillarTotals.Optimization.score / pillarTotals.Optimization.max) * 100),
    'Best Practices': Math.round((pillarTotals['Best Practices'].score / pillarTotals['Best Practices'].max) * 100),
    'Application Ready': Math.round((pillarTotals['Application Ready'].score / pillarTotals['Application Ready'].max) * 100),
  };

  const verdict: FullAuditReport['verdict'] =
    overallScore >= 85
      ? 'Application Ready'
      : overallScore >= 72
      ? 'Strong — Needs Minor Edits'
      : overallScore >= 55
      ? 'At Risk of Filtering'
      : 'High Rejection Risk';

  const indianRedFlags = metrics.filter((m) => m.isIndianFlag);

  const topFixes: FullAuditReport['topFixes'] = [];
  if (hasAnyLegacyField || indianRedFlags.some((f) => f.status === 'fail')) {
    const failedCount = indianRedFlags.filter((f) => f.status === 'fail').length;
    topFixes.push({
      id: 'fix-indian-flags',
      title: `Remove ${failedCount} Indian ATS Red Flag${failedCount === 1 ? '' : 's'}`,
      detail: 'Strip photo, DOB, father’s name, marital status, full street address, and declaration block.',
      pillar: 'Best Practices',
      impactPoints: indianRedFlags.reduce((acc, f) => acc + (f.maxScore - f.score), 0),
      actionType: 'remove-indian-flags',
    });
  }

  metrics
    .filter((m) => m.status !== 'pass' && !m.isIndianFlag)
    .sort((a, b) => (b.maxScore - b.score) - (a.maxScore - a.score))
    .slice(0, topFixes.length > 0 ? 4 : 5)
    .forEach((m) => {
      topFixes.push({
        id: m.id,
        title: m.name,
        detail: m.fixHint || m.detail,
        pillar: m.pillar,
        impactPoints: m.maxScore - m.score,
        actionType: m.id === 'm3-no-pronouns' ? 'fix-pronouns' : 'open-builder',
      });
    });

  return {
    overallScore,
    verdict,
    pillarScores,
    metrics,
    indianRedFlags,
    topFixes,
    estimatedWordCount: wordCount,
    estimatedPages,
  };
}

/** Deterministic offline scanner for instant drag-and-drop DOCX/TXT previews or fallback demos */
export function scanRawTextInstantly(text: string, fileName: string): GuestScanResult {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = clean.split(/\n+/).map((l) => l.trim()).filter(Boolean);

  const detectedIndianFlags: string[] = [];
  INDIAN_TEXT_PATTERNS.forEach((pat) => {
    if (pat.regex.test(clean)) {
      detectedIndianFlags.push(pat.label);
    }
  });
  if (/\b(photo|headshot|passport\s*photo)\b/i.test(clean)) {
    detectedIndianFlags.push('Embedded Photo Reference');
  }

  const metricMatches = clean.match(/(\d+%|\₹\s?\d+|\$\s?\d+|\d+\s?(ms|users|clients|k\+|lakh|cr))/gi) || [];
  const hasPronouns = /\b(i am|i worked|i made|i helped|my role|i hereby)\b/i.test(clean);
  const hasWeak = /\b(worked on|helped with|responsible for|participated in|assisted)\b/i.test(clean);

  const content = Math.max(38, Math.min(96, 62 + metricMatches.length * 6 - (hasWeak ? 14 : 0) - (hasPronouns ? 10 : 0)));
  const format = Math.max(40, Math.min(95, wordCount >= 280 && wordCount <= 680 ? 86 : wordCount < 150 ? 52 : 66));
  const optimization = Math.max(35, Math.min(94, 58 + (clean.toLowerCase().includes('skills') ? 14 : 0) + (clean.toLowerCase().includes('projects') ? 12 : 0)));
  const bestPractices = Math.max(24, Math.min(96, 94 - detectedIndianFlags.length * 16));
  const applicationReady = Math.max(40, Math.min(95, (/@/.test(clean) ? 25 : 0) + (/linkedin/i.test(clean) ? 25 : 0) + (/github|portfolio/i.test(clean) ? 18 : 0) + (/cgpa|%|gpa/i.test(clean) ? 20 : 8)));

  const overallScore = Math.round((content + format + optimization + bestPractices + applicationReady) / 5);

  const redFlags: GuestScanResult['topRedFlags'] = [];
  if (detectedIndianFlags.length > 0) {
    redFlags.push({
      title: `Indian ATS Red Flags (${detectedIndianFlags.length} found)`,
      detail: `Remove ${detectedIndianFlags.slice(0, 3).join(', ')} — global and product MNC parsers penalize legacy biodata.`,
      severity: 'critical',
      impactPoints: Math.min(18, detectedIndianFlags.length * 5),
    });
  }
  if (metricMatches.length < 3) {
    redFlags.push({
      title: 'Missing Quantified Impact',
      detail: `Only ${metricMatches.length} measurable figure(s) found. Add %, ₹/$, latency, or user scale to bullets.`,
      severity: 'critical',
      impactPoints: 11,
    });
  }
  if (hasWeak || hasPronouns) {
    redFlags.push({
      title: hasPronouns ? 'Personal Pronouns & Weak Verbs' : 'Passive or Weak Action Verbs',
      detail: 'Replace "I worked on", "helped", or "responsible for" with ownership verbs (Built, Automated, Reduced).',
      severity: 'warning',
      impactPoints: 8,
    });
  }
  if (!/linkedin/i.test(clean) && redFlags.length < 3) {
    redFlags.push({
      title: 'Missing LinkedIn / Portfolio URL',
      detail: 'Recruiters expect direct profile links in the top header.',
      severity: 'warning',
      impactPoints: 5,
    });
  }

  return {
    fileName,
    overallScore,
    verdict:
      overallScore >= 82
        ? 'Application Ready'
        : overallScore >= 68
        ? 'Needs Targeted Fixes'
        : 'High Risk of ATS Rejection',
    pillars: { content, format, optimization, bestPractices, applicationReady },
    topRedFlags: redFlags.slice(0, 3),
    indianFlagsDetected: detectedIndianFlags,
    extractedSummary: lines.slice(0, 3).join(' · ').slice(0, 180),
    detectedName: lines[0]?.slice(0, 48) || 'Uploaded Resume',
    wordCount,
  };
}

/** Deterministic JD Keyword Taxonomy Matcher (Hard Skills vs Soft Skills vs Tools) */
const KNOWN_HARD_SKILLS = [
  'React', 'React.js', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'Python',
  'Java', 'C++', 'Go', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'GraphQL',
  'REST APIs', 'Microservices', 'Data Structures', 'Algorithms', 'System Design',
  'HTML5', 'CSS3', 'Tailwind', 'Next.js', 'Machine Learning', 'Statistics',
  'Financial Modeling', 'Unit Testing', 'A/B Testing', 'Product Analytics', 'ETL',
  'Kafka', 'Kubernetes', 'CI/CD', 'Spark', 'Pandas', 'Excel', 'Cohort Analysis',
];

const KNOWN_TOOLS = [
  'Git', 'GitHub', 'GitHub Actions', 'Docker', 'AWS', 'GCP', 'Azure', 'Postman',
  'Jira', 'Figma', 'Linux', 'Datadog', 'Tableau', 'Power BI', 'Mixpanel', 'Amplitude',
  'Notion', 'VS Code', 'Slack', 'Terraform', 'Jenkins', 'Kubernetes', 'Sentry',
];

const KNOWN_SOFT_SKILLS = [
  'Stakeholder Management', 'Cross-functional Collaboration', 'Communication',
  'Problem Solving', 'Mentoring', 'Code Reviews', 'Agile', 'Ownership',
  'Technical Documentation', 'Leadership', 'Analytical Thinking', 'Presentation',
];

export interface KeywordMatchGroup {
  category: 'Hard Skills' | 'Tools' | 'Soft Skills';
  matched: string[];
  missing: string[];
}

export interface DeterministicJdMatch {
  matchPercentage: number;
  groups: KeywordMatchGroup[];
  allMatched: string[];
  allMissing: string[];
}

export function matchKeywordsDeterministic(
  resume: ResumeData,
  jobDescription: string
): DeterministicJdMatch {
  const resumeText = formatResumeToPlainText(resume).toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  const evaluate = (list: string[]) => {
    const matched: string[] = [];
    const missing: string[] = [];
    list.forEach((kw) => {
      const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      if (regex.test(jdLower)) {
        if (regex.test(resumeText)) {
          matched.push(kw);
        } else {
          missing.push(kw);
        }
      }
    });
    return { matched, missing };
  };

  const hard = evaluate(KNOWN_HARD_SKILLS);
  const tools = evaluate(KNOWN_TOOLS);
  const soft = evaluate(KNOWN_SOFT_SKILLS);

  const allMatched = [...hard.matched, ...tools.matched, ...soft.matched];
  const allMissing = [...hard.missing, ...tools.missing, ...soft.missing];
  const total = allMatched.length + allMissing.length;
  const matchPercentage = total > 0 ? Math.round((allMatched.length / total) * 100) : 0;

  return {
    matchPercentage,
    groups: [
      { category: 'Hard Skills', ...hard },
      { category: 'Tools', ...tools },
      { category: 'Soft Skills', ...soft },
    ],
    allMatched,
    allMissing,
  };
}
