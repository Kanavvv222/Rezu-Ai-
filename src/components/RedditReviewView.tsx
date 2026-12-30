import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ResumeData } from '../types/resume';
import { formatResumeToPlainText } from '../lib/resumeUtils';
import { draftRedditPostWithAi, type RedditAiResponse } from '../lib/api';
import { RedditLogo } from './AppLogos';

interface RedditReviewViewProps {
  resumeData: ResumeData;
  overallScore: number;
}

const SUBREDDITS = [
  { id: 'resumes', label: 'r/resumes', desc: 'Strict global ATS & bullet critiques' },
  { id: 'developersIndia', label: 'r/developersIndia', desc: 'Indian SDE, startups & switch advice' },
  { id: 'MBAIndia', label: 'r/MBAIndia', desc: 'IIM / consulting / finance CV reviews' },
  { id: 'cscareerquestions', label: 'r/cscareerquestions', desc: 'Global & remote engineering bar' },
];

const GOALS = [
  'Roast',
  'ATS Check',
  'Career Switch',
  'Fresher Review',
] as const;

type ReviewGoal = (typeof GOALS)[number];

interface MaskFlags {
  name: boolean;
  phone: boolean;
  email: boolean;
  college: boolean;
  company: boolean;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyAnonymizer(text: string, data: ResumeData, masks: MaskFlags): string {
  let out = text;

  if (masks.name && data.contact.fullName.trim().length >= 2) {
    out = out.replace(new RegExp(escapeRegex(data.contact.fullName.trim()), 'gi'), '[NAME REDACTED]');
  }
  if (masks.email) {
    if (data.contact.email.trim()) {
      out = out.replace(new RegExp(escapeRegex(data.contact.email.trim()), 'gi'), '[EMAIL REDACTED]');
    }
    out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL REDACTED]');
  }
  if (masks.phone) {
    if (data.contact.phone.trim()) {
      out = out.replace(new RegExp(escapeRegex(data.contact.phone.trim()), 'gi'), '[PHONE REDACTED]');
    }
    out = out.replace(/(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g, '[PHONE REDACTED]');
  }
  if (masks.college) {
    data.education.forEach((edu) => {
      const inst = edu.institution.trim();
      if (inst.length >= 3) {
        out = out.replace(new RegExp(escapeRegex(inst), 'gi'), '[COLLEGE REDACTED]');
        const shortParen = inst.match(/\(([^)]+)\)/)?.[1];
        if (shortParen && shortParen.length >= 3) {
          out = out.replace(new RegExp(escapeRegex(shortParen), 'gi'), '[COLLEGE REDACTED]');
        }
      }
    });
  }
  if (masks.company) {
    data.experience.forEach((exp, idx) => {
      if (exp.company.trim().length >= 2) {
        out = out.replace(
          new RegExp(escapeRegex(exp.company.trim()), 'gi'),
          `[COMPANY ${idx + 1}]`
        );
      }
    });
  }
  return out;
}

export function RedditReviewView({ resumeData, overallScore }: RedditReviewViewProps) {
  const [subreddit, setSubreddit] = useState('developersIndia');
  const [goal, setGoal] = useState<ReviewGoal>('ATS Check');
  const [rightTab, setRightTab] = useState<'post' | 'preview'>('post');
  const [variantSeed, setVariantSeed] = useState(0);
  const [copied, setCopied] = useState(false);

  const [aiDraft, setAiDraft] = useState<RedditAiResponse | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);

  const [masks, setMasks] = useState<MaskFlags>({
    name: true,
    phone: true,
    email: true,
    college: true,
    company: true,
  });

  const allMasked = Object.values(masks).every(Boolean);

  const toggleAllMasks = () => {
    const next = !allMasked;
    setMasks({ name: next, phone: next, email: next, college: next, company: next });
  };

  const anonymizedResume = useMemo(() => {
    return applyAnonymizer(formatResumeToPlainText(resumeData), resumeData, masks);
  }, [resumeData, masks]);

  const fallbackDraft = useMemo(() => {
    const role = resumeData.experience[0]?.role || 'Software / Product Role';
    const yoe = resumeData.experienceLevel === 'fresher' ? 'Fresher (0 YoE)' : '3 YoE';

    const titleVariants: Record<ReviewGoal, string[]> = {
      Roast: [
        `[${yoe}] Roast my ${role} resume — not getting callbacks after 80+ applications`,
        `[Resume Roast] ${yoe} targeting product startups & MNCs — tear it apart honestly`,
      ],
      'ATS Check': [
        `[${yoe}] ATS check for ${role} — scored ${overallScore}/100 locally, what am I missing?`,
        `Need honest ATS & formatting feedback for ${role} (${yoe}, anonymized)`,
      ],
      'Career Switch': [
        `[${yoe}] Switching into ${role} — does my anonymized resume tell a clear story?`,
        `Career switch review: ${yoe} pivoting to high-bar product roles`,
      ],
      'Fresher Review': [
        `[Campus / Fresher] Is my single-column resume ready for off-campus & placement drives?`,
        `Fresher CV check — projects over experience, looking for blunt feedback`,
      ],
    };

    const pickedTitle =
      titleVariants[goal][variantSeed % titleVariants[goal].length];

    const bodyLines = [
      `Hi r/${subreddit},`,
      '',
      `Looking for honest **${goal}** feedback on my anonymized resume (${yoe}, targeting **${role}**).`,
      '',
      '### Context',
      `- **Region:** India / Global Remote`,
      `- **Current ATS Readiness Check:** ${overallScore}/100 (single-column, A4 layout, no photo/DOB/declaration)`,
      `- **Key doubts:** Are my bullets quantified enough, and does anything read like fluff to a hiring manager?`,
      '',
      '### Anonymized Resume Content',
      '```text',
      anonymizedResume.slice(0, 2600),
      '```',
      '',
      'Thanks in advance — happy to answer questions in the thread!',
    ];

    return { title: pickedTitle, body: bodyLines.join('\n') };
  }, [goal, subreddit, resumeData, overallScore, anonymizedResume, variantSeed]);

  const title = aiDraft?.title || fallbackDraft.title;
  const body = aiDraft?.bodyMarkdown || fallbackDraft.body;

  const handleDraftWithAi = async () => {
    setAiBusy(true);
    setAiNote(null);
    try {
      const res = await draftRedditPostWithAi({
        subreddit,
        angle: goal,
        anonymize: Object.values(masks).some(Boolean),
        resumeText: anonymizedResume,
        targetRole: resumeData.experience[0]?.role || 'Software / Product Role',
        overallScore,
      });
      setAiDraft(res);
      setRightTab('post');
      setAiNote(`AI drafted tailored post for r/${subreddit} (flair: ${res.flairSuggestion}).`);
    } catch (err) {
      setAiDraft(null);
      setAiNote(
        err instanceof Error
          ? `Using template draft (${err.message}).`
          : 'Using template draft right now.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(`${title}\n\n${body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const submitUrl = `https://www.reddit.com/r/${encodeURIComponent(
    subreddit
  )}/submit?title=${encodeURIComponent(title)}&text=${encodeURIComponent(body.slice(0, 3200))}`;

  return (
    <div className="view-fade mx-auto flex h-full w-full max-w-[1380px] flex-col gap-4 px-4 py-5 sm:px-6 lg:overflow-hidden lg:px-8">
      {/* Compact Header with Official Reddit Logo */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3.5">
          <RedditLogo className="h-10 w-10 shrink-0 shadow-lg shadow-orange-600/20" />
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-orange-300">
              Check with Reddit · Community Peer Review
            </p>
            <h1 className="mt-0.5 text-[24px] font-bold tracking-[-0.025em] text-white">
              Auto-anonymize and post cleanly to resume subreddits.
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void handleDraftWithAi()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
          >
            {aiBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {aiBusy ? 'Drafting…' : 'Draft with AI'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAiDraft(null);
              setVariantSeed((v) => v + 1);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0A0F24] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-blue-300" />
            Regenerate Title
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Controls & Auto-Anonymizer */}
        <div className="thin-scroll flex flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0F24] p-5 lg:col-span-4">
          {/* Subreddit Selector */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              1. Choose Subreddit
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {SUBREDDITS.map((sub) => {
                const active = subreddit === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setSubreddit(sub.id);
                      setAiDraft(null);
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-orange-400/50 bg-orange-500/12 text-white'
                        : 'border-white/10 bg-[#060A18] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <RedditLogo className="h-5 w-5 shrink-0" />
                    <div className="min-w-0">
                      <p className={`text-[13px] font-bold ${active ? 'text-orange-200' : 'text-white'}`}>
                        {sub.label}
                      </p>
                      <p className="text-[11.5px] text-slate-400">{sub.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Goal Selector */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              2. Review Goal
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGoal(g);
                    setAiDraft(null);
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-[12px] font-semibold transition-colors cursor-pointer ${
                    goal === g
                      ? 'border-blue-400/60 bg-[#2563EB] text-white'
                      : 'border-white/10 bg-[#060A18] text-slate-300 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Auto-Anonymizer Controls */}
          <div className="rounded-xl border border-white/10 bg-[#060A18] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Auto-Anonymizer
              </span>
              <button
                type="button"
                onClick={toggleAllMasks}
                className="text-[11px] font-semibold text-blue-300 hover:underline cursor-pointer"
              >
                {allMasked ? 'Unmask all' : 'Mask all'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[12px]">
              {[
                { key: 'name' as const, label: 'Name' },
                { key: 'phone' as const, label: 'Phone' },
                { key: 'email' as const, label: 'Email' },
                { key: 'college' as const, label: 'College Name' },
                { key: 'company' as const, label: 'Company Names' },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center gap-2 rounded-lg border border-white/10 bg-[#0A0F24] px-2.5 py-1.5 font-medium text-slate-200 cursor-pointer hover:border-white/25 ${
                    item.key === 'company' ? 'col-span-2' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={masks[item.key]}
                    onChange={() =>
                      setMasks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className="accent-blue-500"
                  />
                  <span>Mask {item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Formatted Post + Anonymized Preview Switch */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0A0F24] lg:col-span-8">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#060A18] p-0.5">
              <button
                type="button"
                onClick={() => setRightTab('post')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  rightTab === 'post'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Formatted Reddit Post
              </button>
              <button
                type="button"
                onClick={() => setRightTab('preview')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  rightTab === 'preview'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Anonymized Preview
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyPost()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied Post!' : 'Copy Post for Reddit'}
              </button>
              <a
                href={submitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-white/[0.12]"
              >
                <RedditLogo className="h-4 w-4 shrink-0" />
                Open Reddit
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {aiNote && (
            <div className="shrink-0 border-b border-blue-400/20 bg-blue-500/10 px-5 py-2 text-[12px] text-blue-200">
              {aiNote}
            </div>
          )}

          <div className="thin-scroll flex-1 overflow-y-auto p-5">
            {rightTab === 'post' ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-[#060A18] p-4">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-orange-300">
                    Post Title · r/{subreddit} · Flair: {aiDraft?.flairSuggestion || goal}
                  </p>
                  <p className="mt-1.5 text-[15px] font-bold text-white">{title}</p>
                </div>

                <div>
                  <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Markdown Body (Ready to Paste)
                  </p>
                  <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#030614] p-4 font-mono text-[12px] leading-relaxed text-slate-200">
                    {body}
                  </pre>
                </div>

                {aiDraft && aiDraft.sampleComments?.length > 0 && (
                  <div className="rounded-xl border border-white/10 bg-[#060A18] p-4">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-blue-300">
                      AI-Generated Practice Feedback (not live Reddit comments)
                    </p>
                    <div className="space-y-3">
                      {aiDraft.sampleComments.slice(0, 3).map((c, idx) => (
                        <div key={idx} className="rounded-lg border border-white/[0.08] bg-[#0A0F24] p-3 text-[12px]">
                          <p className="font-semibold text-orange-300">{c.authorLabel}</p>
                          <p className="mt-1 text-slate-200">{c.comment}</p>
                          <p className="mt-1.5 border-l-2 border-blue-400/50 pl-2.5 text-slate-400">
                            <strong className="text-slate-200">Suggested reply:</strong> {c.suggestedReply}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#060A18] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <p className="text-[12.5px] font-bold text-white">
                    Live Masked Resume Preview
                  </p>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    {Object.values(masks).filter(Boolean).length} / 5 PII fields masked
                  </span>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-slate-200">
                  {anonymizedResume}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
