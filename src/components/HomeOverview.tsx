import { useRef, useState } from 'react';
import * as mammoth from 'mammoth';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  LayoutTemplate,
  Loader2,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import type { AppRoute, FullAuditReport, ResumeData } from '../types/resume';
import { SAMPLE_INDIAN_REDFLAG_TEXT } from '../lib/editorialData';
import { scanRawTextInstantly } from '../lib/atsGrader';
import { parseRawTextToResume } from '../lib/resumeParser';
import { fileToBase64, scanResumeWithAi, type GuestScanApiResponse } from '../lib/api';
import { RedditLogo } from './AppLogos';

interface QuickScanState {
  fileName: string;
  score: number;
  verdict: string;
  wordCount: number;
  source: 'ai' | 'local';
  parsedResume?: ResumeData;
  checks: Array<{
    title: string;
    detail: string;
    status: 'pass' | 'warn' | 'fail';
    impact?: string;
  }>;
}

interface HomeOverviewProps {
  onNavigate: (route: AppRoute) => void;
  activeAudit: FullAuditReport;
  resumeData: ResumeData;
  connectedAiCount: number;
  onScanComplete?: (scan: QuickScanState) => void;
  onOpenResumeInEditor?: (parsed: ResumeData, label?: string) => void;
}

function toQuickScanFromLocal(text: string, fileName: string): QuickScanState {
  const res = scanRawTextInstantly(text, fileName);
  const parsedResume = parseRawTextToResume(text, fileName);
  const checks: QuickScanState['checks'] = res.topRedFlags.map((flag) => ({
    title: flag.title,
    detail: flag.detail,
    status: flag.severity === 'critical' ? 'fail' : 'warn',
    impact: flag.impactPoints ? `-${flag.impactPoints} pts` : undefined,
  }));

  if (checks.length < 3) {
    checks.push({
      title:
        res.indianFlagsDetected.length === 0
          ? 'No Photo / DOB / Declaration'
          : `${res.indianFlagsDetected.length} Biodata Flag(s)`,
      detail:
        res.indianFlagsDetected.length === 0
          ? 'Clean global-ready header with zero legacy Indian biodata fields.'
          : `Detected: ${res.indianFlagsDetected.join(', ')}.`,
      status: res.indianFlagsDetected.length === 0 ? 'pass' : 'fail',
    });
  }
  if (checks.length < 3) {
    checks.push({
      title: 'Quantified Outcomes Checked',
      detail: `Scanned ${res.wordCount} words across experience, projects, and skills.`,
      status: res.overallScore >= 78 ? 'pass' : 'warn',
    });
  }

  return {
    fileName,
    score: res.overallScore,
    verdict: res.verdict,
    wordCount: res.wordCount,
    source: 'local',
    parsedResume,
    checks: checks.slice(0, 3),
  };
}

function toQuickScanFromAi(
  apiRes: GuestScanApiResponse,
  fileName: string,
  parsedResume?: ResumeData
): QuickScanState {
  const checks: QuickScanState['checks'] = (apiRes.topRedFlags || [])
    .slice(0, 3)
    .map((flag) => ({
      title: flag.title,
      detail: flag.detail,
      status: flag.severity === 'critical' ? 'fail' : 'warn',
      impact: flag.impactPoints ? `-${Math.abs(Math.round(flag.impactPoints))} pts` : undefined,
    }));

  if (checks.length < 3) {
    checks.push({
      title:
        apiRes.indianFlagsDetected?.length > 0
          ? `${apiRes.indianFlagsDetected.length} Biodata Flag(s)`
          : 'No Legacy Biodata Flags',
      detail:
        apiRes.indianFlagsDetected?.length > 0
          ? `Detected: ${apiRes.indianFlagsDetected.join(', ')}.`
          : 'Clean global-ready header format.',
      status: apiRes.indianFlagsDetected?.length > 0 ? 'fail' : 'pass',
    });
  }

  return {
    fileName,
    score: Math.max(0, Math.min(100, Math.round(apiRes.overallScore))),
    verdict: apiRes.verdict || 'ATS Scan Complete',
    wordCount: apiRes.wordCount || 0,
    source: 'ai',
    parsedResume,
    checks: checks.slice(0, 3),
  };
}

export function HomeOverview({
  onNavigate,
  activeAudit,
  resumeData,
  connectedAiCount,
  onScanComplete,
  onOpenResumeInEditor,
}: HomeOverviewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const scanGenRef = useRef(0);

  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [aiRefining, setAiRefining] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [scanResult, setScanResult] = useState<QuickScanState | null>(null);
  const [focusedCheckIdx, setFocusedCheckIdx] = useState<number | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const stopTimersAndAbort = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedSec(0);
  };

  const runFileScan = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setScanError('Please upload a PDF, DOCX, or TXT file under 5 MB.');
      return;
    }
    stopTimersAndAbort();
    const gen = ++scanGenRef.current;
    setFocusedCheckIdx(null);
    setScanError(null);

    try {
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.pdf')) {
        // PDFs need multimodal extraction — show live timer + Cancel + strict 12s timeout
        setScanning(true);
        setAiRefining(false);
        const start = Date.now();
        timerRef.current = window.setInterval(() => {
          setElapsedSec(Math.floor((Date.now() - start) / 1000));
        }, 500);
        const controller = new AbortController();
        abortRef.current = controller;

        const b64 = await fileToBase64(file);
        try {
          const apiRes = await scanResumeWithAi(
            { fileBase64: b64, mimeType: 'application/pdf', fileName: file.name },
            { signal: controller.signal, timeoutMs: 12000 }
          );
          if (gen !== scanGenRef.current) return;
          const mapped = toQuickScanFromAi(
            apiRes,
            file.name,
            apiRes.extractedSummary
              ? parseRawTextToResume(
                  `${apiRes.detectedName || ''}\nSUMMARY\n${apiRes.extractedSummary}`,
                  file.name
                )
              : undefined
          );
          setScanResult(mapped);
          onScanComplete?.(mapped);
        } catch (err) {
          if (gen !== scanGenRef.current) return;
          setScanError(
            err instanceof Error
              ? `${err.message} For instant editing, upload a .DOCX/.TXT or paste your text in Editor & JD.`
              : 'Could not read PDF quickly. Try .DOCX/.TXT or paste your text in Editor & JD.'
          );
        } finally {
          if (gen === scanGenRef.current) {
            setScanning(false);
            stopTimersAndAbort();
          }
        }
        return;
      }

      // DOCX & TXT: INSTANT local scan + structured parse (< 20ms), zero blocking spinner!
      let rawText = '';
      if (lowerName.endsWith('.docx')) {
        setScanning(true);
        const ab = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer: ab });
        rawText = res.value || '';
        setScanning(false);
      } else {
        rawText = await file.text();
      }

      if (!rawText.trim()) {
        setScanError('This file looks empty. Try another DOCX/TXT or paste your text in Editor & JD.');
        return;
      }

      const instantResult = toQuickScanFromLocal(rawText, file.name);
      setScanResult(instantResult);
      onScanComplete?.(instantResult);

      // Silently refine with AI in the background without blocking the UI
      const controller = new AbortController();
      abortRef.current = controller;
      setAiRefining(true);
      try {
        const apiRes = await scanResumeWithAi(
          { text: rawText, fileName: file.name },
          { signal: controller.signal, timeoutMs: 8500 }
        );
        if (gen !== scanGenRef.current) return;
        const upgraded = toQuickScanFromAi(apiRes, file.name, instantResult.parsedResume);
        setScanResult(upgraded);
        onScanComplete?.(upgraded);
      } catch {
        // Already showing accurate instant local scan — stay calm and silent
      } finally {
        if (gen === scanGenRef.current) setAiRefining(false);
      }
    } catch {
      setScanning(false);
      stopTimersAndAbort();
      setScanError('Could not read the selected file. Please try another PDF, DOCX, or TXT.');
    }
  };

  const runSampleScan = () => {
    stopTimersAndAbort();
    const gen = ++scanGenRef.current;
    setFocusedCheckIdx(null);
    setScanError(null);

    // INSTANT result (< 5ms) — ZERO waiting!
    const instant = toQuickScanFromLocal(
      SAMPLE_INDIAN_REDFLAG_TEXT,
      'Rahul_Verma_Legacy_CV.pdf'
    );
    setScanResult(instant);
    onScanComplete?.(instant);

    // Optional background AI refinement (non-blocking)
    const controller = new AbortController();
    abortRef.current = controller;
    setAiRefining(true);
    void (async () => {
      try {
        const apiRes = await scanResumeWithAi(
          { text: SAMPLE_INDIAN_REDFLAG_TEXT, fileName: 'Rahul_Verma_Legacy_CV.pdf' },
          { signal: controller.signal, timeoutMs: 8500 }
        );
        if (gen !== scanGenRef.current) return;
        const upgraded = toQuickScanFromAi(
          apiRes,
          'Rahul_Verma_Legacy_CV.pdf',
          instant.parsedResume
        );
        setScanResult(upgraded);
        onScanComplete?.(upgraded);
      } catch {
        // Keep instant local audit quietly
      } finally {
        if (gen === scanGenRef.current) setAiRefining(false);
      }
    })();
  };

  const handleCancelPdfScan = () => {
    scanGenRef.current += 1;
    stopTimersAndAbort();
    setScanning(false);
    setAiRefining(false);
    setScanError('Scan cancelled. Upload a .DOCX/.TXT or paste your text in Editor & JD for instant results.');
  };

  const handleFixInEditor = () => {
    if (scanResult?.parsedResume && onOpenResumeInEditor) {
      onOpenResumeInEditor(scanResult.parsedResume, scanResult.fileName);
    } else {
      onNavigate('templates');
    }
  };

  const displayScore = scanResult ? scanResult.score : activeAudit.overallScore;
  const previewData = scanResult?.parsedResume ?? resumeData;
  const primaryExp = previewData.experience[0];
  const secondaryExp = previewData.experience[1];

  const floatingChecks: QuickScanState['checks'] = scanResult
    ? scanResult.checks
    : [
        {
          title: 'Photo / DOB / Declaration',
          detail:
            'Legacy Indian biodata items trigger bias & parsing penalties at MNC and global ATS filters.',
          status: 'pass',
        },
        {
          title: 'Missing Quantified Metrics',
          detail:
            'Drop a PDF or DOCX to check %, latency, revenue, or scale outcomes across bullets.',
          status: 'warn',
        },
        {
          title: 'Weak Action Verbs',
          detail:
            'Flags phrases like "worked on", "helped", or "responsible for" automatically.',
          status: 'warn',
        },
      ];

  const quickLinks: Array<{
    route: AppRoute;
    title: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      route: 'templates',
      title: 'Product Templates',
      meta: "Jake's · Harvard · Bold · Neat",
      icon: LayoutTemplate,
    },
    {
      route: 'use-ai',
      title: 'Use AI',
      meta: 'Gemini live · 5 handoffs',
      icon: Sparkles,
    },
    {
      route: 'reddit',
      title: 'Check with Reddit',
      meta: 'r/resumes · r/developersIndia',
      icon: MessageSquare,
    },
  ];

  const renderStatusIcon = (status: 'pass' | 'warn' | 'fail') => {
    if (status === 'fail') return <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />;
    if (status === 'warn')
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />;
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
  };

  return (
    <section className="view-fade hero-starfield relative flex min-h-full w-full flex-col justify-between overflow-x-clip px-4 pt-6 pb-5 text-white sm:px-6 lg:h-full lg:overflow-hidden lg:px-8 lg:pt-8 lg:pb-4">
      {/* Subtle Architectural Square Grid */}
      <div
        aria-hidden="true"
        className="hero-grid-overlay pointer-events-none absolute inset-0"
      />

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void runFileScan(f);
          e.target.value = '';
        }}
      />

      {/* Main Centered Hero Stage */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1220px] flex-1 flex-col items-center justify-center">
        {/* Centered Trust Badge */}
        <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-[12px] font-medium text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md">
          <span className="flex -space-x-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#030614] bg-indigo-500 text-[8px] font-bold text-white">
              R
            </span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#030614] bg-sky-500 text-[8px] font-bold text-white">
              G
            </span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#030614] bg-emerald-500 text-[8px] font-bold text-white">
              D
            </span>
          </span>
          <span>India &amp; Global ATS Workspace</span>
        </div>

        {/* Centered Metallic Headline */}
        <h1 className="mt-4 max-w-4xl text-center text-[clamp(2.25rem,4.9vw,4.15rem)] font-medium leading-[1.04] tracking-[-0.035em]">
          <span className="hero-headline-grad block">Build ATS-safe resumes.</span>
          <span className="hero-headline-sub block">Get shortlisted faster.</span>
        </h1>

        {/* Centered Subheadline (existing copy kept verbatim) */}
        <p className="mt-3.5 max-w-2xl text-center text-[14.5px] leading-relaxed text-slate-300/85 sm:text-[15.5px]">
          Designed for campus placements, product startups, MNC switches, and global
          remote roles. Verify A4 &amp; Letter formatting, strip Indian biodata red
          flags, and sync with your favorite AI tools.
        </p>

        {/* Centered Primary + Secondary Buttons */}
        <div className="relative z-20 mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className="hero-cta-primary inline-flex items-center gap-2 rounded-lg border border-blue-300/35 px-5 py-2.5 text-[13.5px] font-semibold text-white transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            Open Product Templates
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="rounded-lg border border-white/18 bg-[#0b1022]/80 px-5 py-2.5 text-[13.5px] font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/10 cursor-pointer"
          >
            View Pricing
          </button>
        </div>

        {/* Centerpiece: Tilted White Resume Sheet + Flanking Floating Chips */}
        <div className="relative mt-2 flex w-full max-w-[1060px] flex-col items-center">
          {/* Left Upper Muted Chip (Check 1) */}
          <button
            type="button"
            onClick={() => setFocusedCheckIdx(focusedCheckIdx === 0 ? null : 0)}
            className={`hero-float-chip hidden lg:flex absolute left-4 top-2 z-20 max-w-[270px] items-center gap-2 rounded-xl border px-3.5 py-2 text-left text-[12px] transition-all cursor-pointer ${
              scanResult
                ? 'border-white/25 text-slate-100 opacity-100'
                : 'border-white/12 text-slate-300/75 opacity-70 hover:opacity-100 hover:border-white/30'
            }`}
          >
            {renderStatusIcon(floatingChecks[0].status)}
            <span className="truncate font-medium">{floatingChecks[0].title}</span>
            {floatingChecks[0].impact && (
              <span className="ml-auto font-mono text-[10.5px] font-semibold text-rose-300">
                {floatingChecks[0].impact}
              </span>
            )}
          </button>

          {/* Left Lower Sharp Chip (Check 2) */}
          <button
            type="button"
            onClick={() => setFocusedCheckIdx(focusedCheckIdx === 1 ? null : 1)}
            className="hero-float-chip hidden lg:flex absolute left-10 bottom-16 z-20 max-w-[295px] items-center gap-2 rounded-xl border border-white/25 px-3.5 py-2 text-left text-[12px] text-slate-100 transition-transform hover:-translate-y-0.5 hover:border-blue-300/50 cursor-pointer"
          >
            {renderStatusIcon(floatingChecks[1].status)}
            <span className="truncate font-medium">{floatingChecks[1].title}</span>
            {floatingChecks[1].impact && (
              <span className="ml-auto font-mono text-[10.5px] font-semibold text-amber-300">
                {floatingChecks[1].impact}
              </span>
            )}
          </button>

          {/* Right Sharp Chip (Check 3) */}
          <button
            type="button"
            onClick={() => setFocusedCheckIdx(focusedCheckIdx === 2 ? null : 2)}
            className="hero-float-chip hidden lg:flex absolute right-6 top-16 z-20 max-w-[300px] items-center gap-2 rounded-xl border border-white/25 px-3.5 py-2 text-left text-[12px] text-slate-100 transition-transform hover:-translate-y-0.5 hover:border-blue-300/50 cursor-pointer"
          >
            {renderStatusIcon(floatingChecks[2].status)}
            <span className="truncate font-medium">{floatingChecks[2].title}</span>
            {floatingChecks[2].impact && (
              <span className="ml-auto font-mono text-[10.5px] font-semibold text-amber-300">
                {floatingChecks[2].impact}
              </span>
            )}
          </button>

          {/* Perspective Tilted Resume Dropzone Card */}
          <div className="hero-tilted-wrap relative mt-1 flex w-full justify-center">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void runFileScan(f);
              }}
              aria-label="Drop a PDF or DOCX resume here for instant ATS scan"
              className={`hero-tilted-sheet relative w-full max-w-[540px] cursor-pointer overflow-hidden rounded-lg bg-gradient-to-b from-[#cfd7eb]/90 via-[#eef2fb] to-white px-7 py-5 text-[#0F172A] ${
                dragging ? 'is-dragging' : ''
              }`}
            >
              {/* Soft Top Fade Into Dark Background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0b1229]/75 via-[#1c2649]/25 to-transparent"
              />

              {scanning && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/92 backdrop-blur-xs"
                >
                  <Loader2 className="h-7 w-7 animate-spin text-[#1E40AF]" />
                  <p className="mt-2 text-[13px] font-semibold text-[#0F172A]">
                    Reading PDF &amp; checking red flags… {elapsedSec > 0 ? `(${elapsedSec}s)` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={handleCancelPdfScan}
                    className="mt-2 rounded-md border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Realistic Miniature Resume Layout */}
              <div className="relative z-10 grid grid-cols-12 gap-5 pt-4 text-left">
                {/* Left Sidebar Column */}
                <div className="col-span-4 space-y-2.5 border-r border-slate-300/70 pr-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-tight text-slate-900">
                      {previewData.contact.fullName || 'Candidate Name'}
                    </p>
                    <p className="text-[8.5px] font-medium text-slate-500">
                      {previewData.contact.location || 'Bengaluru, India'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-800">
                      contact
                    </p>
                    <p className="mt-0.5 truncate text-[8px] text-slate-600">
                      {previewData.contact.phone || '+91 98765 43210'}
                    </p>
                    <p className="truncate text-[8px] text-slate-600">
                      {previewData.contact.email || 'name@example.com'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-800">
                      skills
                    </p>
                    <p className="mt-0.5 line-clamp-3 text-[8px] leading-relaxed text-slate-600">
                      {previewData.skills.technical || 'TypeScript, Python, SQL'}
                      {previewData.skills.tools ? ` · ${previewData.skills.tools}` : ''}
                    </p>
                  </div>
                </div>

                {/* Right Main Column */}
                <div className="col-span-8 space-y-2">
                  <div>
                    <p className="text-[9.5px] font-bold text-slate-900">
                      {primaryExp?.role || 'Senior Software Engineer'}
                    </p>
                    <p className="text-[8px] font-medium text-slate-500">
                      {primaryExp?.company || 'Razorpay'} ·{' '}
                      {primaryExp?.duration || '2022 – Present'}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-[8px] leading-snug text-slate-700">
                      {(primaryExp?.bullets || []).slice(0, 3).map((b, i) => (
                        <li key={i} className="truncate">
                          – {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {secondaryExp && (
                    <div className="pt-1">
                      <p className="text-[9px] font-bold text-slate-900">
                        {secondaryExp.role}
                      </p>
                      <p className="text-[7.5px] font-medium text-slate-500">
                        {secondaryExp.company} · {secondaryExp.duration}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[7.5px] leading-snug text-slate-600">
                        – {secondaryExp.bullets[0]}
                      </p>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 pt-1 text-[8px] font-semibold text-[#1E40AF]">
                    <Upload className="h-2.5 w-2.5" />
                    <span>
                      {scanResult
                        ? `Scanned: ${scanResult.fileName} — click to replace`
                        : 'Drop PDF / DOCX here for instant ATS scan'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Match Percentage Readout Directly Below Sheet (Matches Screenshot) */}
          <div className="relative z-20 mt-3 flex flex-col items-center">
            <p className="flex flex-wrap items-center justify-center gap-2 text-[20px] font-medium tracking-[-0.02em] text-slate-100 tabular-nums sm:text-[22px]">
              <span>{displayScore}% match</span>
              {scanResult && (
                <span className="text-[12.5px] font-normal text-blue-300">
                  · {scanResult.verdict} ({scanResult.source === 'ai' ? 'AI Audit' : 'Instant Scan'})
                </span>
              )}
              {aiRefining && (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/25 bg-blue-500/12 px-2 py-0.5 text-[11px] font-medium text-blue-200">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Refining with AI…
                </span>
              )}
            </p>
            {scanError && (
              <p className="mt-1 max-w-lg text-center text-[11.5px] text-amber-300">
                {scanError}
              </p>
            )}

            {/* Compact Upload / Sample / Reset Action Line */}
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 font-medium text-blue-300 transition-colors hover:text-white cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Drop / Upload PDF or DOCX
              </button>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              {!scanResult ? (
                <button
                  type="button"
                  onClick={runSampleScan}
                  disabled={scanning}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-white cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Try sample Indian CV (with red flags)
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleFixInEditor}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                  >
                    Open &amp; Fix in Editor
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopTimersAndAbort();
                      setAiRefining(false);
                      setScanResult(null);
                      setFocusedCheckIdx(null);
                      setScanError(null);
                    }}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </>
              )}
            </div>

            {/* Optional Focused Check Detail Strip (or Mobile Compact Checks) */}
            {focusedCheckIdx !== null && (
              <div className="hero-float-chip mt-2.5 flex max-w-xl items-start gap-2.5 rounded-xl border border-blue-400/35 px-4 py-2 text-left text-[12px] text-slate-200">
                {renderStatusIcon(floatingChecks[focusedCheckIdx].status)}
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-white">
                    {floatingChecks[focusedCheckIdx].title}:
                  </span>{' '}
                  <span className="text-slate-300">
                    {floatingChecks[focusedCheckIdx].detail}
                  </span>
                </div>
              </div>
            )}

            {/* Mobile-only compact 3-check list */}
            <div className="mt-3 grid w-full max-w-md grid-cols-1 gap-1.5 lg:hidden">
              {floatingChecks.map((chk) => (
                <div
                  key={chk.title}
                  className="hero-float-chip flex items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-[11.5px] text-slate-200"
                >
                  {renderStatusIcon(chk.status)}
                  <span className="truncate font-medium">{chk.title}</span>
                  {chk.impact && (
                    <span className="ml-auto font-mono text-[10.5px] text-rose-300">
                      {chk.impact}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Single-Row Bottom Strip: Active Metrics + Quick-Launch Links */}
      <footer className="relative z-10 mx-auto mt-3 flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3 text-[12px]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-400">
          <span>
            Active draft score:{' '}
            <strong className="font-mono text-slate-100 tabular-nums">
              {activeAudit.overallScore}/100
            </strong>
          </span>
          <span>
            Formats: <strong className="text-slate-200">A4 (India) &amp; US Letter</strong>
          </span>
          <span className="hidden sm:inline">
            Target bars:{' '}
            <strong className="text-slate-200">
              Razorpay · Google · Deloitte · Zoho
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className="group inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-left text-[12px] font-medium text-slate-200 transition-colors hover:border-blue-400/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                {item.route === 'reddit' ? (
                  <RedditLogo className="h-4 w-4 shrink-0" />
                ) : (
                  <Icon className="h-3.5 w-3.5 text-blue-300" />
                )}
                <span>{item.title}</span>
                <span className="hidden font-mono text-[10px] text-slate-400 xl:inline">
                  · {item.meta}
                </span>
              </button>
            );
          })}
        </div>
      </footer>
    </section>
  );
}
