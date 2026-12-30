import { useEffect, useMemo, useRef, useState } from 'react';
import * as mammoth from 'mammoth';
import {
  AlertTriangle,
  Check,
  Download,
  Edit3,
  Eye,
  FileText,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  DividerStyle,
  FontChoice,
  PaperSize,
  ResumeData,
  ResumeLayoutSettings,
  ResumeTemplate,
  TemplateCategory,
} from '../types/resume';
import { SAMPLE_INDIAN_REDFLAG_TEXT, TEMPLATE_CATALOG } from '../lib/editorialData';
import { createId, formatResumeToPlainText } from '../lib/resumeUtils';
import {
  countIndianRedFlags,
  parseRawTextToResume,
  stripIndianRedFlags,
} from '../lib/resumeParser';
import {
  analyzeJdWithAi,
  extractLocalKeywords,
  improveBulletWithAi,
  type JdAnalysisResponse,
} from '../lib/api';
import { ResumeSheet } from './ResumeSheet';

const CATEGORIES: TemplateCategory[] = [
  'All',
  'Tech / Software',
  'Finance / MBA',
  'Freshers / Campus',
  'Creative',
  'Executive',
];

type EditorSection = 'profile' | 'experience' | 'education' | 'jd';

interface TemplatesLibraryViewProps {
  resumeData: ResumeData;
  onResumeChange: (next: ResumeData) => void;
  layout: ResumeLayoutSettings;
  onLayoutChange: (next: ResumeLayoutSettings) => void;
  jobDescription: string;
  onJobDescriptionChange: (jd: string) => void;
  onExportPdf: () => void;
  onExportDocx: () => void;
  onSaveSnapshot: () => void;
  overallScore: number;
  openEditorNonce?: number;
}

export function TemplatesLibraryView({
  resumeData,
  onResumeChange,
  layout,
  onLayoutChange,
  jobDescription,
  onJobDescriptionChange,
  onExportPdf,
  onExportDocx,
  onSaveSnapshot,
  overallScore,
  openEditorNonce = 0,
}: TemplatesLibraryViewProps) {
  const [category, setCategory] = useState<TemplateCategory>('All');
  const [selectedId, setSelectedId] = useState<ResumeTemplate>(layout.template);
  const [mode, setMode] = useState<'preview' | 'edit'>(() =>
    openEditorNonce > 0 ? 'edit' : 'preview'
  );
  const [editorTab, setEditorTab] = useState<EditorSection>('profile');

  const [improvingKey, setImprovingKey] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const [jdBusy, setJdBusy] = useState(false);
  const [jdSource, setJdSource] = useState<'ai' | 'local' | null>(null);
  const [jdResult, setJdResult] = useState<JdAnalysisResponse | null>(null);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const redFlagCount = useMemo(() => countIndianRedFlags(resumeData), [resumeData]);

  useEffect(() => {
    if (openEditorNonce > 0) {
      setMode('edit');
      setEditorTab('profile');
    }
  }, [openEditorNonce]);

  const filteredTemplates = useMemo(() => {
    if (category === 'All') return TEMPLATE_CATALOG;
    return TEMPLATE_CATALOG.filter((t) => t.category === category);
  }, [category]);

  const activeMeta =
    TEMPLATE_CATALOG.find((t) => t.id === selectedId) || TEMPLATE_CATALOG[0];

  const previewLayout: ResumeLayoutSettings = {
    ...layout,
    template: selectedId,
  };

  const applyTemplate = (id: ResumeTemplate) => {
    const meta = TEMPLATE_CATALOG.find((t) => t.id === id);
    setSelectedId(id);
    onLayoutChange({
      ...layout,
      template: id,
      font: meta?.defaultFont ?? layout.font,
      divider: id === 'executive' ? 'double' : id === 'minimalist' ? 'none' : 'line',
    });
  };

  const handleImproveBullet = async (
    expIdx: number,
    bulletIdx: number,
    currentBullet: string,
    roleContext: string
  ) => {
    const key = `${expIdx}-${bulletIdx}`;
    setImprovingKey(key);
    setAiMessage(null);
    try {
      const res = await improveBulletWithAi({
        bullet: currentBullet,
        context: roleContext,
        jobDescription,
      });
      onResumeChange({
        ...resumeData,
        experience: resumeData.experience.map((item, idx) =>
          idx === expIdx
            ? {
                ...item,
                bullets: item.bullets.map((b, bi) =>
                  bi === bulletIdx ? res.improved : b
                ),
              }
            : item
        ),
      });
      setAiMessage(`AI tightened bullet: ${res.reason}`);
    } catch (err) {
      setAiMessage(
        err instanceof Error ? err.message : 'Could not reach AI bullet improver.'
      );
    } finally {
      setImprovingKey(null);
    }
  };

  const handleAnalyzeJd = async () => {
    if (!jobDescription.trim()) return;
    setAiMessage(null);
    // Show instant deterministic keyword match immediately so users never stare at a spinner
    const instant = extractLocalKeywords(jobDescription, resumeData);
    setJdResult(instant);
    setJdSource('local');
    setJdBusy(true);
    try {
      const res = await analyzeJdWithAi({
        jobDescription,
        resumeText: formatResumeToPlainText(resumeData),
      });
      setJdResult(res);
      setJdSource('ai');
    } catch {
      // Keep the instant local match visible without noisy failure
    } finally {
      setJdBusy(false);
    }
  };

  const handleFixRedFlags = () => {
    if (redFlagCount === 0) return;
    const cleaned = stripIndianRedFlags(resumeData);
    onResumeChange(cleaned);
    setAiMessage(
      `Removed ${redFlagCount} legacy biodata red flag${redFlagCount === 1 ? '' : 's'} (photo/DOB/address/declaration).`
    );
  };

  const applyImportedText = (raw: string, sourceLabel: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setImportError('Paste resume text or choose a .DOCX / .TXT file first.');
      return;
    }
    const parsed = parseRawTextToResume(trimmed, sourceLabel);
    onResumeChange(parsed);
    const flags = countIndianRedFlags(parsed);
    setShowImportModal(false);
    setImportText('');
    setImportError(null);
    setMode('edit');
    setEditorTab('profile');
    setAiMessage(
      flags > 0
        ? `Imported "${sourceLabel}" — found ${flags} legacy red flag${flags === 1 ? '' : 's'} you can strip in one click.`
        : `Imported "${sourceLabel}" into the live editor.`
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportBusy(true);
    setImportError(null);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const extracted = await mammoth.extractRawText({ arrayBuffer });
        applyImportedText(extracted.value || '', file.name);
      } else if (lower.endsWith('.txt') || file.type === 'text/plain') {
        const text = await file.text();
        applyImportedText(text, file.name);
      } else {
        setImportError(
          'Use .DOCX or .TXT for instant editor import, or paste your PDF text below.'
        );
      }
    } catch {
      setImportError('Could not read that file. Try pasting your resume text below.');
    } finally {
      setImportBusy(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-white/12 bg-[#060A18] px-3 py-1.5 text-[12.5px] text-slate-100 placeholder-slate-500 focus:border-blue-400 focus:outline-none';
  const labelCls =
    'mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400';

  return (
    <div className="view-fade mx-auto flex h-full w-full max-w-[1380px] flex-col gap-4 px-4 py-4 sm:px-6 lg:overflow-hidden lg:px-8">
      {/* Top Filter Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0A0F24] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-[12px] text-slate-400">
          <span className="hidden sm:inline">
            Showing <strong className="text-white">{filteredTemplates.length}</strong> of{' '}
            {TEMPLATE_CATALOG.length} templates
          </span>
          <span className="rounded-md border border-blue-400/25 bg-blue-500/15 px-2 py-1 font-mono text-[11px] font-semibold text-blue-200 tabular-nums">
            ATS {overallScore}/100
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Template Grid OR Full Tabbed Editor & JD Matcher */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A0F24] lg:col-span-5">
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#060A18] p-0.5">
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-semibold cursor-pointer ${
                  mode === 'preview'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Templates ({filteredTemplates.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-semibold cursor-pointer ${
                  mode === 'edit'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editor &amp; JD
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setShowImportModal(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-400/25 bg-blue-500/12 px-2.5 py-1 text-[11.5px] font-semibold text-blue-200 hover:bg-blue-500/20 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Import
              </button>
              <button
                type="button"
                onClick={onSaveSnapshot}
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11.5px] font-semibold text-slate-100 hover:bg-white/[0.09] cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 text-blue-400" />
                Save
              </button>
            </div>
          </div>

          {mode === 'preview' ? (
            <div className="thin-scroll grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-3.5">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-400 ring-2 ring-blue-500/30 bg-blue-500/10'
                        : 'border-white/10 bg-[#060A18] hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-[132px] overflow-hidden border-b border-white/10 bg-[#0E1530] p-2">
                      <div className="h-full overflow-hidden rounded-sm border border-slate-200 bg-white">
                        <ResumeSheet
                          data={resumeData}
                          layout={{
                            template: tpl.id,
                            paperSize: layout.paperSize,
                            font: tpl.defaultFont,
                            margin: 'compact',
                            divider:
                              tpl.id === 'executive'
                                ? 'double'
                                : tpl.id === 'minimalist'
                                ? 'none'
                                : 'line',
                          }}
                          miniature
                        />
                      </div>
                      {tpl.badge && (
                        <span className="absolute right-2 top-2 rounded bg-[#030614]/90 px-1.5 py-0.5 text-[9px] font-semibold text-blue-200">
                          {tpl.badge}
                        </span>
                      )}
                      {isSelected && (
                        <span className="absolute bottom-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-white shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="text-[12.5px] font-bold text-white">{tpl.name}</p>
                      <p className="truncate text-[10.5px] text-slate-400">{tpl.category}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Editor Sub-Tabs */}
              <div className="flex shrink-0 items-center gap-1 border-b border-white/10 bg-[#060A18] px-3 py-2">
                {[
                  { id: 'profile' as const, label: 'Profile' },
                  { id: 'experience' as const, label: 'Experience' },
                  { id: 'education' as const, label: 'Edu & Certs' },
                  { id: 'jd' as const, label: 'JD Match' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      editorTab === t.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {redFlagCount > 0 && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-400/25 bg-amber-500/12 px-4 py-2">
                  <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="truncate">
                      {redFlagCount} legacy biodata red flag{redFlagCount === 1 ? '' : 's'} detected
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFixRedFlags}
                    className="shrink-0 rounded-md bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-[#030614] hover:bg-amber-300 cursor-pointer"
                  >
                    Remove {redFlagCount} Red Flag{redFlagCount === 1 ? '' : 's'}
                  </button>
                </div>
              )}

              {aiMessage && (
                <div className="shrink-0 border-b border-blue-400/20 bg-blue-500/10 px-4 py-2 text-[11.5px] text-blue-200">
                  {aiMessage}
                </div>
              )}

              <div className="thin-scroll flex-1 space-y-4 overflow-y-auto p-4">
                {editorTab === 'profile' && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="col-span-2">
                        <label className={labelCls}>Full Name</label>
                        <input
                          className={inputCls}
                          value={resumeData.contact.fullName}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              contact: { ...resumeData.contact, fullName: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Email</label>
                        <input
                          className={inputCls}
                          value={resumeData.contact.email}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              contact: { ...resumeData.contact, email: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Phone</label>
                        <input
                          className={inputCls}
                          value={resumeData.contact.phone}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              contact: { ...resumeData.contact, phone: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>City, Country</label>
                        <input
                          className={inputCls}
                          value={resumeData.contact.location}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              contact: { ...resumeData.contact, location: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>LinkedIn</label>
                        <input
                          className={inputCls}
                          value={resumeData.contact.linkedin}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              contact: { ...resumeData.contact, linkedin: e.target.value },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Summary</label>
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={resumeData.summary}
                        onChange={(e) =>
                          onResumeChange({ ...resumeData, summary: e.target.value })
                        }
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Technical Skills</label>
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={resumeData.skills.technical}
                        onChange={(e) =>
                          onResumeChange({
                            ...resumeData,
                            skills: { ...resumeData.skills, technical: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Tools &amp; Cloud</label>
                      <input
                        className={inputCls}
                        value={resumeData.skills.tools}
                        onChange={(e) =>
                          onResumeChange({
                            ...resumeData,
                            skills: { ...resumeData.skills, tools: e.target.value },
                          })
                        }
                      />
                    </div>
                  </>
                )}

                {editorTab === 'experience' && (
                  <div className="space-y-4">
                    {resumeData.experience.map((exp, expIdx) => (
                      <div
                        key={exp.id}
                        className="space-y-2.5 rounded-xl border border-white/10 bg-[#060A18] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-blue-300">
                            Role {expIdx + 1}
                          </span>
                          {resumeData.experience.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onResumeChange({
                                  ...resumeData,
                                  experience: resumeData.experience.filter(
                                    (_, i) => i !== expIdx
                                  ),
                                })
                              }
                              className="text-slate-400 hover:text-rose-400 cursor-pointer"
                              aria-label="Remove role"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className={inputCls}
                            placeholder="Job Title"
                            value={exp.role}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                experience: resumeData.experience.map((it, i) =>
                                  i === expIdx ? { ...it, role: e.target.value } : it
                                ),
                              })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Company"
                            value={exp.company}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                experience: resumeData.experience.map((it, i) =>
                                  i === expIdx ? { ...it, company: e.target.value } : it
                                ),
                              })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Duration"
                            value={exp.duration}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                experience: resumeData.experience.map((it, i) =>
                                  i === expIdx ? { ...it, duration: e.target.value } : it
                                ),
                              })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="City"
                            value={exp.location}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                experience: resumeData.experience.map((it, i) =>
                                  i === expIdx ? { ...it, location: e.target.value } : it
                                ),
                              })
                            }
                          />
                        </div>
                        <div className="space-y-2 pt-1">
                          {exp.bullets.map((bullet, bi) => {
                            const key = `${expIdx}-${bi}`;
                            return (
                              <div key={key} className="space-y-1">
                                <textarea
                                  rows={2}
                                  className={inputCls}
                                  value={bullet}
                                  onChange={(e) =>
                                    onResumeChange({
                                      ...resumeData,
                                      experience: resumeData.experience.map((it, i) =>
                                        i === expIdx
                                          ? {
                                              ...it,
                                              bullets: it.bullets.map((b, bIdx) =>
                                                bIdx === bi ? e.target.value : b
                                              ),
                                            }
                                          : it
                                      ),
                                    })
                                  }
                                />
                                <div className="flex items-center justify-between">
                                  <button
                                    type="button"
                                    disabled={improvingKey === key || !bullet.trim()}
                                    onClick={() =>
                                      void handleImproveBullet(
                                        expIdx,
                                        bi,
                                        bullet,
                                        `${exp.role} at ${exp.company}`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-blue-400/25 bg-blue-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-blue-200 hover:bg-blue-500/20 disabled:opacity-50 cursor-pointer"
                                  >
                                    {improvingKey === key ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Sparkles className="h-3 w-3" />
                                    )}
                                    Improve with AI
                                  </button>
                                  {exp.bullets.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onResumeChange({
                                          ...resumeData,
                                          experience: resumeData.experience.map((it, i) =>
                                            i === expIdx
                                              ? {
                                                  ...it,
                                                  bullets: it.bullets.filter(
                                                    (_, bIdx) => bIdx !== bi
                                                  ),
                                                }
                                              : it
                                          ),
                                        })
                                      }
                                      className="text-[10.5px] text-slate-500 hover:text-rose-400 cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() =>
                              onResumeChange({
                                ...resumeData,
                                experience: resumeData.experience.map((it, i) =>
                                  i === expIdx
                                    ? { ...it, bullets: [...it.bullets, ''] }
                                    : it
                                ),
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-blue-300 hover:text-blue-200 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Bullet
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onResumeChange({
                          ...resumeData,
                          experience: [
                            ...resumeData.experience,
                            {
                              id: createId('exp'),
                              role: 'Software Engineer',
                              company: 'Company Name',
                              location: 'Bengaluru, India',
                              duration: '2025 – Present',
                              type: 'full-time',
                              bullets: ['Built and shipped a key feature that improved team workflow.'],
                            },
                          ],
                        })
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 py-2 text-[12px] font-semibold text-slate-200 hover:border-blue-400/50 hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Experience Role
                    </button>
                  </div>
                )}

                {editorTab === 'education' && (
                  <div className="space-y-3">
                    {resumeData.education.map((edu, idx) => (
                      <div
                        key={edu.id}
                        className="space-y-2 rounded-xl border border-white/10 bg-[#060A18] p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-blue-300">
                            Education {idx + 1}
                          </span>
                          {resumeData.education.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onResumeChange({
                                  ...resumeData,
                                  education: resumeData.education.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <input
                          className={inputCls}
                          placeholder="Degree"
                          value={edu.degree}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              education: resumeData.education.map((ed, i) =>
                                i === idx ? { ...ed, degree: e.target.value } : ed
                              ),
                            })
                          }
                        />
                        <input
                          className={inputCls}
                          placeholder="Institution"
                          value={edu.institution}
                          onChange={(e) =>
                            onResumeChange({
                              ...resumeData,
                              education: resumeData.education.map((ed, i) =>
                                i === idx ? { ...ed, institution: e.target.value } : ed
                              ),
                            })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className={inputCls}
                            placeholder="Year"
                            value={edu.year}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                education: resumeData.education.map((ed, i) =>
                                  i === idx ? { ...ed, year: e.target.value } : ed
                                ),
                              })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="CGPA / %"
                            value={edu.score}
                            onChange={(e) =>
                              onResumeChange({
                                ...resumeData,
                                education: resumeData.education.map((ed, i) =>
                                  i === idx ? { ...ed, score: e.target.value } : ed
                                ),
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onResumeChange({
                          ...resumeData,
                          education: [
                            ...resumeData.education,
                            {
                              id: createId('edu'),
                              degree: 'Degree / Diploma',
                              institution: 'University Name',
                              location: 'India',
                              year: '2026',
                              score: 'CGPA: 8.5 / 10',
                            },
                          ],
                        })
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 py-2 text-[12px] font-semibold text-slate-200 hover:border-blue-400/50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Education
                    </button>
                  </div>
                )}

                {editorTab === 'jd' && (
                  <div className="space-y-3">
                    <div>
                      <label className={labelCls}>Paste Job Description (LinkedIn / Naukri / Unstop)</label>
                      <textarea
                        rows={5}
                        className={inputCls}
                        value={jobDescription}
                        onChange={(e) => onJobDescriptionChange(e.target.value)}
                        placeholder="Paste target job description here..."
                      />
                    </div>
                    <button
                      type="button"
                      disabled={jdBusy || !jobDescription.trim()}
                      onClick={() => void handleAnalyzeJd()}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2 text-[12.5px] font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                    >
                      {jdBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Target className="h-4 w-4" />
                      )}
                      {jdBusy ? 'Analyzing JD keywords…' : 'Analyze JD Keyword Match'}
                    </button>

                    {jdResult && (
                      <div className="space-y-3 rounded-xl border border-white/10 bg-[#060A18] p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-blue-300">
                            {jdSource === 'ai' ? 'AI Keyword Match' : 'Instant Keyword Match'}
                          </span>
                          {jdBusy && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Refining with AI…
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] leading-snug text-slate-300">
                          {jdResult.roleSummary}
                        </p>
                        <div>
                          <p className="mb-1.5 text-[10.5px] font-semibold uppercase text-emerald-300">
                            Matched ({jdResult.matchedKeywords.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {jdResult.matchedKeywords.map((k) => (
                              <span
                                key={k}
                                className="rounded border border-emerald-400/25 bg-emerald-500/12 px-2 py-0.5 text-[11px] text-emerald-200"
                              >
                                {k}
                              </span>
                            ))}
                          </div>
                        </div>
                        {jdResult.missingFromResume.length > 0 && (
                          <div>
                            <p className="mb-1.5 text-[10.5px] font-semibold uppercase text-amber-300">
                              Missing ({jdResult.missingFromResume.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {jdResult.missingFromResume.map((k) => (
                                <span
                                  key={k}
                                  className="rounded border border-amber-400/25 bg-amber-500/12 px-2 py-0.5 text-[11px] text-amber-200"
                                >
                                  {k}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        <ul className="space-y-1 border-t border-white/10 pt-2.5 text-[11.5px] text-slate-300">
                          {jdResult.tailoringTips.map((tip, idx) => (
                            <li key={idx}>• {tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Live Preview Controls + White Paper Sheet inside Dark Tray */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#060A18] lg:col-span-7">
          {/* Controls Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0A0F24] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <p className="text-[13.5px] font-bold text-white leading-tight">
                  {activeMeta.name}
                </p>
                <p className="text-[11px] text-slate-400">{activeMeta.audience}</p>
              </div>

              <div className="mx-1 hidden h-6 w-px bg-white/12 sm:block" />

              {/* A4 / Letter Toggle */}
              <div className="inline-flex rounded-lg border border-white/12 bg-[#060A18] p-0.5">
                {(['a4', 'letter'] as PaperSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onLayoutChange({ ...layout, paperSize: sz })}
                    className={`rounded-md px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer ${
                      layout.paperSize === sz
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sz === 'a4' ? 'A4 (India)' : 'Letter (US)'}
                  </button>
                ))}
              </div>

              {/* Font Choice */}
              <select
                aria-label="Font family"
                value={layout.font}
                onChange={(e) =>
                  onLayoutChange({ ...layout, font: e.target.value as FontChoice })
                }
                className="rounded-lg border border-white/12 bg-[#060A18] px-2 py-1 text-[11.5px] font-medium text-slate-100"
              >
                <option value="sans" className="bg-[#0B1126] text-white">Sans</option>
                <option value="serif" className="bg-[#0B1126] text-white">Serif</option>
              </select>

              {/* Divider Choice */}
              <select
                aria-label="Section divider style"
                value={layout.divider}
                onChange={(e) =>
                  onLayoutChange({ ...layout, divider: e.target.value as DividerStyle })
                }
                className="rounded-lg border border-white/12 bg-[#060A18] px-2 py-1 text-[11.5px] font-medium text-slate-100"
              >
                <option value="line" className="bg-[#0B1126] text-white">Line Rule</option>
                <option value="double" className="bg-[#0B1126] text-white">Double Rule</option>
                <option value="none" className="bg-[#0B1126] text-white">Clean (No Rule)</option>
              </select>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  applyTemplate(selectedId);
                  setMode('edit');
                }}
                className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
              >
                Use This Template
              </button>
              <button
                type="button"
                onClick={onExportPdf}
                title="Download Vector PDF"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={onExportDocx}
                title="Download Word DOCX"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" /> .DOCX
              </button>
            </div>
          </div>

          {/* Scrollable Paper Container */}
          <div className="thin-scroll flex-1 overflow-y-auto p-5">
            <ResumeSheet data={resumeData} layout={previewLayout} showPageGuide />
          </div>
        </div>
      </div>

      {/* Instant Resume Import Modal (.DOCX / .TXT / Paste Text) */}
      {showImportModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="view-fade w-full max-w-lg rounded-2xl border border-white/12 bg-[#0B1126] p-5 text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-white">Import Resume</h2>
                <p className="mt-0.5 text-[12.5px] text-slate-400">
                  Upload a .DOCX/.TXT file or paste resume text to load it straight into the live editor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                aria-label="Close import modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                ref={importFileRef}
                type="file"
                accept=".docx,.txt,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={importBusy}
                onClick={() => importFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/30 bg-blue-500/15 px-3 py-1.5 text-[12px] font-semibold text-blue-100 hover:bg-blue-500/25 disabled:opacity-60 cursor-pointer"
              >
                {importBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Choose .DOCX / .TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportText(SAMPLE_INDIAN_REDFLAG_TEXT);
                  setImportError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/[0.08] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-amber-300" />
                Load Sample CV
              </button>
            </div>

            <textarea
              rows={8}
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                if (importError) setImportError(null);
              }}
              placeholder="Or paste your full resume text here..."
              className="mt-3 w-full rounded-xl border border-white/12 bg-[#060A18] p-3 text-[12.5px] leading-relaxed text-slate-100 placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />

            {importError && (
              <p className="mt-2 text-[12px] text-rose-300">{importError}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[12.5px] font-medium text-slate-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => applyImportedText(importText, 'Pasted Resume')}
                disabled={!importText.trim()}
                className="rounded-lg bg-[#2563EB] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
              >
                Load Into Editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
