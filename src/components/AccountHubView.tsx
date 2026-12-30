import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  AccountTab,
  AiAppConnectionState,
  AiAppId,
  AppRoute,
  AuthUser,
  PaperSize,
  SavedResume,
} from '../types/resume';
import { AI_APPS_CATALOG, PRICING_TIERS } from '../lib/editorialData';
import { formatRelativeDate } from '../lib/resumeUtils';
import { AiAppLogo, RedditLogo } from './AppLogos';

interface AccountHubViewProps {
  user: AuthUser;
  activeTab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  onUpdateUser: (next: AuthUser) => void;
  savedResumes: SavedResume[];
  activeResumeScore: number;
  onOpenResumeInBuilder: (item?: SavedResume) => void;
  onExportPdf: () => void;
  onNavigate: (route: AppRoute) => void;
  onDeleteSavedResume?: (id: string) => void;
}

const TABS: Array<{
  id: AccountTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'profile', label: 'Profile & Preferences', icon: User },
  { id: 'resumes', label: 'My Resumes', icon: FileText },
  { id: 'billing', label: 'Plan Access', icon: CreditCard },
  { id: 'apps', label: 'AI Workflows', icon: Sparkles },
];

export function AccountHubView({
  user,
  activeTab,
  onTabChange,
  onUpdateUser,
  savedResumes,
  activeResumeScore,
  onOpenResumeInBuilder,
  onExportPdf,
  onNavigate,
  onDeleteSavedResume,
}: AccountHubViewProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.photoURL]);
  const displayResumes: Array<{
    id: string;
    label: string;
    role: string;
    score: number;
    updatedLabel: string;
    item?: SavedResume;
  }> = [
    {
      id: 'active-draft',
      label: 'Active Workspace Resume',
      role: user.targetRole,
      score: activeResumeScore,
      updatedLabel: 'Editing now',
    },
    ...savedResumes.map((s) => ({
      id: s.id,
      label: s.label,
      role: s.targetRole,
      score: s.score ?? activeResumeScore,
      updatedLabel: formatRelativeDate(s.updatedAt),
      item: s,
    })),
  ];

  const freePlan = PRICING_TIERS[0];

  return (
    <div className="view-fade mx-auto flex h-full w-full max-w-[1260px] flex-col gap-5 px-4 py-6 sm:px-6 lg:overflow-hidden lg:px-8">
      {/* Profile Banner */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0A0F24] px-6 py-4">
        <div className="flex items-center gap-4">
          {user.photoURL && !avatarFailed ? (
            <img
              src={user.photoURL}
              alt={user.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-blue-400/40"
            />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563EB] text-[15px] font-bold text-white">
              {user.avatarInitials}
            </span>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[19px] font-bold text-white">{user.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                {user.emailVerified ? 'Google Verified' : 'Google Connected'}
              </span>
            </div>
            <p className="text-[13px] text-slate-400">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-blue-400/30 bg-blue-500/15 px-3 py-1.5 text-[12px] font-bold uppercase tracking-wide text-blue-200">
            Free Plan
          </span>
        </div>
      </div>

      {/* Tabbed Shell */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Tab Rail */}
        <nav className="flex flex-row gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0A0F24] p-2 lg:col-span-3 lg:flex-col lg:self-start">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-500/15 text-blue-200 ring-1 ring-inset ring-blue-400/25'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Tab Content */}
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0F24] p-6 lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h2 className="text-[17px] font-bold text-white">
                  Profile &amp; Preferences
                </h2>
                <p className="text-[13px] text-slate-400">
                  Synced securely to your Google account across devices.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-slate-300">
                    Full Name
                  </label>
                  <input
                    value={user.name}
                    onChange={(e) => onUpdateUser({ ...user, name: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[13.5px] text-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-slate-300">
                    Email (Google Account)
                  </label>
                  <input
                    disabled
                    value={user.email}
                    className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[13.5px] text-slate-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11.5px] font-semibold text-slate-300">
                    Target Role
                  </label>
                  <input
                    value={user.targetRole}
                    onChange={(e) => onUpdateUser({ ...user, targetRole: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#060A18] px-3 py-2 text-[13.5px] text-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-slate-300">
                    Default Paper Size
                  </label>
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#060A18] p-0.5">
                    {(['a4', 'letter'] as PaperSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onUpdateUser({ ...user, defaultPaperSize: sz })}
                        className={`rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold cursor-pointer ${
                          user.defaultPaperSize === sz
                            ? 'bg-[#2563EB] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {sz === 'a4' ? 'A4 (India)' : 'Letter (US)'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-slate-300">
                    Primary Job Market
                  </label>
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#060A18] p-0.5">
                    {(['India', 'Global'] as const).map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => onUpdateUser({ ...user, region: reg })}
                        className={`rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold cursor-pointer ${
                          user.region === reg
                            ? 'bg-[#2563EB] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'resumes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[17px] font-bold text-white">My Resumes</h2>
                  <p className="text-[13px] text-slate-400">
                    Edit, sync to AI apps, review on Reddit, or export watermark-free PDFs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('templates')}
                  className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#3B82F6] cursor-pointer"
                >
                  + New Resume
                </button>
              </div>

              <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
                {displayResumes.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-4 bg-[#060A18] px-4 py-3.5 hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-white">{r.label}</p>
                      <p className="text-[12px] text-slate-400">
                        {r.role} · {r.updatedLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-blue-400/25 bg-blue-500/15 px-2.5 py-1 font-mono text-[11.5px] font-bold text-blue-200 tabular-nums">
                        {r.score}/100
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenResumeInBuilder(r.item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('use-ai')}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-blue-300" /> Sync AI
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('reddit')}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] cursor-pointer"
                      >
                        <RedditLogo className="h-3.5 w-3.5 shrink-0" /> Reddit
                      </button>
                      <button
                        type="button"
                        onClick={onExportPdf}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#3B82F6] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" /> Export
                      </button>
                      {r.item && onDeleteSavedResume && (
                        <button
                          type="button"
                          onClick={() => onDeleteSavedResume(r.id)}
                          aria-label={`Delete ${r.label}`}
                          className="inline-flex items-center justify-center rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h2 className="text-[17px] font-bold text-white">Plan Access</h2>
                <p className="text-[13px] text-slate-400">
                  All subscriptions have been removed. Your account includes everything through our former Plus tier at no cost.
                </p>
              </div>

              <div className="rounded-2xl border border-blue-400/40 bg-blue-500/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-bold text-white">{freePlan.name}</p>
                    <p className="text-[12.5px] text-slate-300">Active now · No billing or renewals</p>
                  </div>
                  <span className="rounded-lg bg-[#2563EB] px-3 py-1 font-mono text-[13px] font-bold text-white">
                    ₹0 Forever
                  </span>
                </div>

                <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[13px] text-slate-200">
                  {freePlan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
              >
                View Included Features &amp; Roadmap →
              </button>
            </div>
          )}

          {activeTab === 'apps' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[17px] font-bold text-white">AI Workflows</h2>
                  <p className="text-[13px] text-slate-400">
                    Gemini runs live via API. External AI tools use pre-filled prompt launches or downloadable context files.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('use-ai')}
                  className="text-[12.5px] font-semibold text-blue-300 hover:underline cursor-pointer"
                >
                  Open Use AI Hub →
                </button>
              </div>

              <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
                {AI_APPS_CATALOG.map((app) => {
                  const isLive = app.integrationMode === 'live-api';
                  return (
                    <div
                      key={app.id}
                      className="flex flex-wrap items-center justify-between gap-4 bg-[#060A18] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${app.accentBg}`}
                        >
                          <AiAppLogo id={app.id} className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-[14px] font-bold text-white">{app.name}</p>
                          <p className="text-[12px] text-slate-400">
                            {app.vendor} · {app.capability}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            isLive
                              ? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300'
                              : app.integrationMode === 'prompt-handoff'
                              ? 'border-blue-400/25 bg-blue-500/10 text-blue-200'
                              : 'border-white/15 bg-white/[0.05] text-slate-300'
                          }`}
                        >
                          {app.modeLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('use-ai')}
                          className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
                        >
                          Open →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
