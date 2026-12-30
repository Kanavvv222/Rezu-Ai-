import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AiAppConnectionState,
  AiAppId,
  AiAppSyncPrefs,
  ResumeData,
} from '../types/resume';
import { AI_APPS_CATALOG, type AiAppMeta } from '../lib/editorialData';
import { formatResumeToPlainText } from '../lib/resumeUtils';
import {
  fetchBackendStatus,
  generateOutreachWithAi,
  runAgentChatWithAi,
  type AgentChatResponse,
  type OutreachResponse,
  type OutreachType,
} from '../lib/api';
import { AiAppLogo } from './AppLogos';

interface UseAiSyncHubProps {
  resumeData: ResumeData;
  jobDescription: string;
  overallScore: number;
  syncMap: Record<AiAppId, AiAppConnectionState>;
  onUpdateSync: (id: AiAppId, next: AiAppConnectionState) => void;
  onApplyResumeUpdate?: (next: ResumeData, summary: string) => void;
}

const OUTREACH_MODES: Array<{ id: OutreachType; label: string; hint: string }> = [
  { id: 'referral', label: 'Referral DM', hint: 'Short 60-word LinkedIn ask' },
  { id: 'cover-letter', label: 'Cover Letter', hint: 'Tailored 240-word letter' },
  { id: 'cold-email', label: 'Cold Email', hint: 'Direct hiring manager email' },
  { id: 'resignation', label: 'Resignation', hint: 'Notice-period letter' },
];

function buildContextContent(
  app: AiAppMeta,
  prefs: AiAppSyncPrefs,
  resumeData: ResumeData,
  jobDescription: string,
  overallScore: number
): string {
  const plain = formatResumeToPlainText(resumeData).trim();
  const jd = jobDescription.trim();

  if (app.id === 'cursor') {
    const lines = [
      '---',
      'description: Active resume context and ATS formatting constraints for edits',
      'globs: ["**/*.tex", "**/*.md", "**/resume*"]',
      'alwaysApply: false',
      '---',
      '',
      '# Resume Editing Rules',
      '',
    ];
    if (prefs.syncAtsRules) {
      lines.push(
        `- Keep formatting single-column (A4 or US Letter), with linear reading order.`,
        `- Never include photo, date of birth, father's name, marital status, full street address, or declaration.`,
        `- Start bullets with strong action verbs and NEVER fabricate numbers or employers.`,
        `- Current local ATS readiness score: ${overallScore}/100.`,
        ''
      );
    }
    if (prefs.syncActiveResume) {
      lines.push('## Active Resume', '', plain.slice(0, 5000), '');
    }
    if (prefs.syncTargetJd && jd) {
      lines.push('## Target Job Description', '', jd.slice(0, 3000), '');
    }
    return lines.join('\n').trim();
  }

  if (app.id === 'notebooklm') {
    const sections = [`# Resume & Interview Study Bundle — ${resumeData.contact.fullName || 'Candidate'}`];
    if (prefs.syncAtsRules) {
      sections.push(`Current ATS Readiness Check: ${overallScore}/100.`);
    }
    if (prefs.syncActiveResume) {
      sections.push(`## Resume\n\n${plain}`);
    }
    if (prefs.syncTargetJd && jd) {
      sections.push(`## Target Job Description\n\n${jd}`);
    }
    sections.push(
      '## Suggested Prompts in NotebookLM\n\n- Generate a 5-minute audio interview briefing strictly from these sources.\n- List the 6 toughest technical & behavioral questions an interviewer will ask.\n- Flag any vague claim that lacks concrete proof.'
    );
    return sections.join('\n\n');
  }

  const sections: string[] = [];
  if (prefs.syncAtsRules) {
    sections.push(
      `Rules: Keep every claim truthful (never invent numbers, employers, or skills). Enforce single-column ATS formatting, strong action verbs, and no photo/DOB/declaration. Current ATS readiness score: ${overallScore}/100.`
    );
  }
  if (prefs.syncActiveResume) {
    sections.push(`--- ACTIVE RESUME ---\n${plain.slice(0, 1800)}`);
  }
  if (prefs.syncTargetJd && jd) {
    sections.push(`--- TARGET JOB DESCRIPTION ---\n${jd.slice(0, 900)}`);
  }
  sections.push(
    app.id === 'perplexity'
      ? 'Task: Research the target company in the JD above (recent product launches, engineering/hiring focus, and news) and suggest 3 specific outreach angles grounded in my resume.'
      : app.id === 'claude'
      ? 'Task: Tighten my weakest experience bullets for clarity and impact without fabricating metrics, then point out the biggest gap vs the JD.'
      : 'Task: Review my resume line-by-line against the target JD. Tighten weak phrasing truthfully and ask me 3 hard mock interview questions.'
  );
  return sections.join('\n\n');
}

function buildPrefilledLaunchUrl(app: AiAppMeta, promptText: string): string {
  if (!app.prefillParam) return app.launchUrl;
  // Keep URL query safely within browser/server length limits (~1,800 chars encoded)
  const truncated = promptText.slice(0, 1100);
  const sep = app.launchUrl.includes('?') ? '&' : '?';
  return `${app.launchUrl}${sep}${app.prefillParam}=${encodeURIComponent(truncated)}`;
}

function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function UseAiSyncHub({
  resumeData,
  jobDescription,
  overallScore,
  syncMap,
  onUpdateSync,
  onApplyResumeUpdate,
}: UseAiSyncHubProps) {
  const [selectedId, setSelectedId] = useState<AiAppId | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Live Gemini workspace state
  const [geminiTab, setGeminiTab] = useState<'agent' | 'outreach'>('agent');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentChatResponse | null>(null);
  const [agentHistory, setAgentHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [agentApplied, setAgentApplied] = useState(false);

  const [outreachType, setOutreachType] = useState<OutreachType>('referral');
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [noticeDays, setNoticeDays] = useState(60);
  const [buyoutRequested, setBuyoutRequested] = useState(false);
  const [outreachBusy, setOutreachBusy] = useState(false);
  const [outreachError, setOutreachError] = useState<string | null>(null);
  const [outreachResult, setOutreachResult] = useState<OutreachResponse | null>(null);

  useEffect(() => {
    let active = true;
    void fetchBackendStatus().then((st) => {
      if (active) setAiConfigured(st.aiConfigured);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeApp = selectedId
    ? AI_APPS_CATALOG.find((a) => a.id === selectedId) || null
    : null;
  const activeState = selectedId ? syncMap[selectedId] : null;

  const activeSnippet = useMemo(() => {
    if (!activeApp || !activeState) return '';
    return buildContextContent(
      activeApp,
      activeState.prefs,
      resumeData,
      jobDescription,
      overallScore
    );
  }, [activeApp, activeState, resumeData, jobDescription, overallScore]);

  const launchHref = useMemo(() => {
    if (!activeApp) return '#';
    return buildPrefilledLaunchUrl(activeApp, activeSnippet);
  }, [activeApp, activeSnippet]);

  const togglePref = (id: AiAppId, key: keyof AiAppSyncPrefs) => {
    const cur = syncMap[id];
    onUpdateSync(id, {
      ...cur,
      prefs: {
        ...cur.prefs,
        [key]: !cur.prefs[key],
      },
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const handleRunAgent = async (presetPrompt?: string) => {
    const prompt = (presetPrompt ?? agentPrompt).trim();
    if (!prompt) return;
    setAgentBusy(true);
    setAgentError(null);
    setAgentApplied(false);
    try {
      const res = await runAgentChatWithAi({
        message: prompt,
        resumeData,
        jobDescription,
        history: agentHistory,
      });
      setAgentResult(res);
      setAgentHistory((prev) => [
        ...prev.slice(-4),
        { role: 'user', text: prompt },
        { role: 'assistant', text: res.reply },
      ]);
      if (!presetPrompt) setAgentPrompt('');
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Could not run Gemini agent.');
    } finally {
      setAgentBusy(false);
    }
  };

  const handleGenerateOutreach = async () => {
    setOutreachBusy(true);
    setOutreachError(null);
    try {
      const res = await generateOutreachWithAi({
        type: outreachType,
        resumeData,
        jobDescription,
        companyName: companyName.trim() || undefined,
        roleTitle: roleTitle.trim() || resumeData.experience[0]?.role || undefined,
        recipientName: recipientName.trim() || undefined,
        noticeDays: outreachType === 'resignation' ? noticeDays : undefined,
        buyoutRequested: outreachType === 'resignation' ? buyoutRequested : undefined,
      });
      setOutreachResult(res);
    } catch (err) {
      setOutreachError(err instanceof Error ? err.message : 'Could not generate draft.');
    } finally {
      setOutreachBusy(false);
    }
  };

  const renderBadge = (app: AiAppMeta) => {
    if (app.integrationMode === 'live-api') {
      const live = aiConfigured === true;
      const checking = aiConfigured === null;
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            live
              ? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300'
              : checking
              ? 'border-white/15 bg-white/[0.05] text-slate-300'
              : 'border-amber-400/30 bg-amber-500/12 text-amber-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              live ? 'bg-emerald-400' : checking ? 'bg-slate-400' : 'bg-amber-400'
            }`}
          />
          {live ? 'Live API' : checking ? 'Checking…' : 'Key Required'}
        </span>
      );
    }
    if (app.integrationMode === 'prompt-handoff') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-200">
          Prompt Handoff
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-slate-200">
        File Export
      </span>
    );
  };

  return (
    <div className="view-fade hero-starfield relative mx-auto flex h-full w-full flex-col justify-center px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6">
        {/* Honest Header */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-blue-300">
              Use AI · Real Workflows
            </p>
            <h1 className="mt-1 text-[clamp(1.75rem,2.6vw,2.25rem)] font-bold tracking-[-0.025em] text-white">
              Use live AI &amp; launch your resume anywhere.
            </h1>
            <p className="mt-1 max-w-2xl text-[14px] text-slate-400">
              Gemini runs live inside this app via server API. ChatGPT, Claude, and Perplexity launch directly with your resume prompt pre-filled; NotebookLM and Cursor export real ready-to-use files.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/12 bg-[#0A0F24] px-4 py-2.5 text-[12.5px] text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                aiConfigured ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>
              {aiConfigured === null
                ? 'Checking live API…'
                : aiConfigured
                ? '1 live API · 3 direct launches · 2 exports'
                : 'Gemini key needed · 5 handoffs ready'}
            </span>
          </div>
        </div>

        {/* 6-Card AI App Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AI_APPS_CATALOG.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => setSelectedId(app.id)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left backdrop-blur-sm transition-all hover:-translate-y-0.5 cursor-pointer ${
                app.integrationMode === 'live-api'
                  ? 'border-blue-400/35 bg-[#0C1430]/95 hover:border-blue-400/70'
                  : 'border-white/10 bg-[#0A0F24]/90 hover:border-blue-400/45 hover:bg-[#0E1530]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${app.accentBg}`}
                  >
                    <AiAppLogo id={app.id} className="h-6 w-6" />
                  </span>
                  {renderBadge(app)}
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-[17px] font-bold text-white">{app.name}</h2>
                    <span className="text-[11.5px] text-slate-400">{app.vendor}</span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-snug text-slate-300/85">
                    {app.tagline}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[12px]">
                <span className="font-medium text-blue-300">{app.capability}</span>
                <span className="text-slate-300 group-hover:text-white">
                  {app.integrationMode === 'live-api'
                    ? 'Open Workspace →'
                    : app.integrationMode === 'prompt-handoff'
                    ? 'Prepare & Launch →'
                    : 'Build & Download →'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Real Modal Panel */}
      {activeApp && activeState && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeApp.name} Workspace`}
        >
          <div className="view-fade flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0B1126] text-slate-100 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${activeApp.accentBg}`}
                >
                  <AiAppLogo id={activeApp.id} className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[17px] font-bold text-white">{activeApp.name}</h2>
                    {renderBadge(activeApp)}
                  </div>
                  <p className="text-[12px] text-slate-400">
                    {activeApp.vendor} · {activeApp.capability}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close panel"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* LIVE GEMINI WORKSPACE */}
            {activeApp.integrationMode === 'live-api' ? (
              <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#060A18] p-0.5">
                    <button
                      type="button"
                      onClick={() => setGeminiTab('agent')}
                      className={`rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                        geminiTab === 'agent'
                          ? 'bg-[#2563EB] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Live Resume Agent
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeminiTab('outreach')}
                      className={`rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                        geminiTab === 'outreach'
                          ? 'bg-[#2563EB] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      DMs, Cover &amp; Resignation Letters
                    </button>
                  </div>
                  <a
                    href={activeApp.launchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-300 hover:text-white"
                  >
                    Open gemini.google.com <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {geminiTab === 'agent' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Tighten my weakest experience bullets without inventing numbers',
                        'Tailor my summary and skills order for the target JD',
                        'List the top 3 reasons a recruiter might reject this resume',
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={agentBusy || aiConfigured === false}
                          onClick={() => void handleRunAgent(chip)}
                          className="rounded-lg border border-white/12 bg-[#060A18] px-2.5 py-1.5 text-[11.5px] text-slate-200 hover:border-blue-400/50 hover:text-white disabled:opacity-50 cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        value={agentPrompt}
                        onChange={(e) => setAgentPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleRunAgent();
                          }
                        }}
                        placeholder="Ask Gemini to review or edit your active resume..."
                        className="flex-1 rounded-xl border border-white/12 bg-[#060A18] px-3.5 py-2.5 text-[13px] text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={agentBusy || !agentPrompt.trim() || aiConfigured === false}
                        onClick={() => void handleRunAgent()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                      >
                        {agentBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Run
                      </button>
                    </div>

                    {aiConfigured === false && (
                      <p className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-[12px] text-amber-200">
                        Live Gemini calls require GEMINI_API_KEY in Settings → Secrets.
                      </p>
                    )}

                    {agentError && (
                      <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-[12px] text-rose-200">
                        {agentError}
                      </p>
                    )}

                    {agentResult && (
                      <div className="space-y-3 rounded-xl border border-blue-400/25 bg-[#060A18] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-blue-300">
                            <Sparkles className="h-3.5 w-3.5" />
                            Gemini Response
                          </span>
                          {agentResult.shouldApplyUpdate && onApplyResumeUpdate && (
                            <button
                              type="button"
                              disabled={agentApplied}
                              onClick={() => {
                                onApplyResumeUpdate(
                                  agentResult.updatedResume,
                                  agentResult.patchSummary || 'Applied Gemini resume edits'
                                );
                                setAgentApplied(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-emerald-500 disabled:bg-emerald-700/70 cursor-pointer"
                            >
                              {agentApplied ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Applied
                                </>
                              ) : (
                                'Apply Changes to Resume'
                              )}
                            </button>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-200">
                          {agentResult.reply}
                        </p>
                        {agentResult.patchSummary && (
                          <p className="border-t border-white/10 pt-2 text-[11.5px] text-slate-400">
                            <strong className="text-slate-200">Summary:</strong> {agentResult.patchSummary}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {OUTREACH_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setOutreachType(m.id);
                            setOutreachResult(null);
                          }}
                          className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                            outreachType === m.id
                              ? 'border-blue-400/60 bg-[#2563EB]/20 text-white'
                              : 'border-white/10 bg-[#060A18] text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <p className="text-[12px] font-bold">{m.label}</p>
                          <p className="text-[10.5px] text-slate-400">{m.hint}</p>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={outreachType === 'resignation' ? 'Current Company' : 'Target Company (e.g. Razorpay)'}
                        className="rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[12.5px] text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
                      />
                      <input
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        placeholder="Role Title (optional)"
                        className="rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[12.5px] text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
                      />
                      {outreachType === 'resignation' ? (
                        <div className="flex items-center gap-3 sm:col-span-2">
                          <select
                            value={noticeDays}
                            onChange={(e) => setNoticeDays(Number(e.target.value))}
                            className="rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[12.5px] text-white"
                          >
                            <option value={30}>30-day notice</option>
                            <option value={60}>60-day notice</option>
                            <option value={90}>90-day notice</option>
                          </select>
                          <label className="inline-flex items-center gap-2 text-[12.5px] text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={buyoutRequested}
                              onChange={(e) => setBuyoutRequested(e.target.checked)}
                              className="accent-blue-500"
                            />
                            Request early release / buyout
                          </label>
                        </div>
                      ) : (
                        <input
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="Recipient First Name (optional)"
                          className="rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[12.5px] text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none sm:col-span-2"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={outreachBusy || aiConfigured === false}
                      onClick={() => void handleGenerateOutreach()}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-2.5 text-[13px] font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                    >
                      {outreachBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {outreachBusy ? 'Generating with Gemini…' : 'Generate Draft Now'}
                    </button>

                    {outreachError && (
                      <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-[12px] text-rose-200">
                        {outreachError}
                      </p>
                    )}

                    {outreachResult && (
                      <div className="space-y-2.5 rounded-xl border border-white/12 bg-[#060A18] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-bold text-blue-300">
                            {outreachResult.subject}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                'outreach',
                                `${outreachResult.subject}\n\n${outreachResult.body}`
                              )
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
                          >
                            {copiedKey === 'outreach' ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-blue-300" />
                            )}
                            {copiedKey === 'outreach' ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <pre className="thin-scroll max-h-[210px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/[0.08] bg-[#030614] p-3 font-sans text-[12.5px] leading-relaxed text-slate-200">
                          {outreachResult.body}
                        </pre>
                        {outreachResult.tip && (
                          <p className="text-[11.5px] text-slate-400">
                            Tip: {outreachResult.tip}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* HONEST PROMPT HANDOFF & FILE EXPORT PANELS */
              <>
                <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[12.5px] leading-relaxed text-slate-300">
                    {activeApp.modeNote}
                  </div>

                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Include in {activeApp.integrationMode === 'file-export' ? 'Export' : 'Prompt'}
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {[
                        { key: 'syncActiveResume' as const, label: 'Active Resume' },
                        { key: 'syncTargetJd' as const, label: 'Target JD' },
                        { key: 'syncAtsRules' as const, label: 'ATS Rules' },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#060A18] px-3 py-2.5 text-[12.5px] font-medium text-slate-200 cursor-pointer hover:border-blue-400/40"
                        >
                          <input
                            type="checkbox"
                            checked={activeState.prefs[item.key]}
                            onChange={() => togglePref(activeApp.id, item.key)}
                            className="accent-blue-500"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        {activeApp.snippetLabel}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopy(activeApp.id, activeSnippet)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
                      >
                        {copiedKey === activeApp.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-blue-300" />
                        )}
                        {copiedKey === activeApp.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="thin-scroll mt-2 max-h-[240px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#030614] p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
                      {activeSnippet}
                    </pre>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.02] px-6 py-3.5">
                  <span className="text-[11.5px] text-slate-400">
                    {activeApp.integrationMode === 'file-export'
                      ? `File: ${activeApp.exportFileName}`
                      : 'Copies full prompt & pre-fills query'}
                  </span>
                  <div className="flex items-center gap-2">
                    {activeApp.exportFileName && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(activeApp.exportFileName!, activeSnippet)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-white/[0.14] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-blue-300" />
                        Download {activeApp.exportFileName}
                      </button>
                    )}
                    <a
                      href={launchHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void handleCopy(activeApp.id, activeSnippet)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#3B82F6]"
                    >
                      {activeApp.prefillParam
                        ? `Launch ${activeApp.name}`
                        : `Open ${activeApp.name}`}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
