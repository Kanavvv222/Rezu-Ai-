import { Fragment, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Clock, ShieldCheck } from 'lucide-react';
import {
  FUTURE_ROADMAP_ITEMS,
  PRICING_COMPARISON_MATRIX,
  PRICING_FAQS,
  PRICING_TIERS,
} from '../lib/editorialData';

interface PricingSaaSViewProps {
  onStartBuilding: () => void;
}

export function PricingSaaSView({ onStartBuilding }: PricingSaaSViewProps) {
  const [subTab, setSubTab] = useState<'overview' | 'compare' | 'faq'>('overview');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const freePlan = PRICING_TIERS[0];

  return (
    <div className="view-fade hero-starfield mx-auto flex h-full w-full flex-col gap-5 px-4 py-5 sm:px-6 lg:overflow-hidden lg:px-8">
      <div className="mx-auto flex h-full w-full max-w-[1220px] flex-col gap-4 lg:overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-blue-300">
              Pricing · 100% Free Access
            </p>
            <h1 className="mt-0.5 text-[24px] font-bold tracking-[-0.025em] text-white">
              Free to use — no subscriptions.
            </h1>
            <p className="mt-1 text-[13px] text-slate-400">
              No credit card required. Build, scan, edit, and export your resumes cleanly at no cost.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/12 bg-[#0A0F24] p-1">
            {[
              { id: 'overview' as const, label: 'Free Plan' },
              { id: 'compare' as const, label: 'Included vs Later' },
              { id: 'faq' as const, label: 'FAQ' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  subTab === t.id
                    ? 'bg-white/[0.14] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pb-2">
          {subTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Main Free Plan Card */}
                <div className="flex flex-col rounded-2xl border border-blue-400/50 bg-gradient-to-b from-blue-600/18 to-[#0A0F24] p-6 backdrop-blur-sm lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block rounded-md bg-[#2563EB] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white">
                      {freePlan.badge || 'Free Forever'}
                    </span>
                    <span className="text-[12px] font-medium text-emerald-300">
                      No credit card required
                    </span>
                  </div>

                  <h2 className="mt-3 text-[22px] font-bold text-white">{freePlan.name}</h2>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-slate-300">
                    {freePlan.tagline}
                  </p>

                  <div className="my-5 flex items-baseline gap-2 border-y border-white/10 py-4">
                    <span className="font-mono text-[40px] font-bold tracking-tight text-white tabular-nums">
                      {freePlan.priceLabel}
                    </span>
                    <span className="text-[13.5px] text-slate-400">
                      / free — zero subscriptions or renewals
                    </span>
                  </div>

                  <ul className="grid flex-1 grid-cols-1 gap-2.5 text-[13px] leading-snug text-slate-200/90 sm:grid-cols-2">
                    {freePlan.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={onStartBuilding}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
                  >
                    {freePlan.ctaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Room to Grow / Coming Later Roadmap Card */}
                <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0A0F24]/90 p-6 backdrop-blur-sm lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-300" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-blue-300">
                      Room to Grow
                    </span>
                  </div>
                  <h2 className="mt-2 text-[19px] font-bold text-white">Planned Later</h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                    Nothing below is sold or locked right now — these are optional capabilities we have left room to add as ResuAi grows.
                  </p>

                  <div className="mt-5 space-y-3">
                    {FUTURE_ROADMAP_ITEMS.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-xl border border-white/10 bg-[#060A18] p-3.5"
                      >
                        <p className="text-[13.5px] font-semibold text-white">{item.title}</p>
                        <p className="mt-0.5 text-[12px] leading-snug text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0A0F24]/80 px-4 py-2.5 text-[12px] text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  100% free core workspace with no recurring charges. Optional upgrades may be introduced later.
                </span>
                <span className="text-slate-400">
                  Optional Google sign-in for cloud saving
                </span>
              </div>
            </div>
          )}

          {subTab === 'compare' && (
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0A0F24]">
              <table className="w-full min-w-[560px] border-collapse text-left text-[12.5px]">
                <thead className="sticky top-0 z-10 bg-[#0E1530]">
                  <tr className="border-b border-white/10">
                    <th className="px-5 py-3 font-bold text-white">Feature</th>
                    <th className="px-5 py-3 font-bold text-blue-300">Included Free Now</th>
                    <th className="px-5 py-3 font-semibold text-slate-400">Planned Later</th>
                  </tr>
                </thead>
                <tbody>
                  {PRICING_COMPARISON_MATRIX.map((sec) => (
                    <Fragment key={sec.group}>
                      <tr className="border-y border-white/10 bg-white/[0.03]">
                        <td
                          colSpan={3}
                          className="px-5 py-2 text-[10.5px] font-bold uppercase tracking-[0.09em] text-blue-300/90"
                        >
                          {sec.group}
                        </td>
                      </tr>
                      {sec.rows.map((row) => (
                        <tr key={row.feature} className="border-b border-white/[0.07] last:border-b-0">
                          <td className="px-5 py-2.5 font-medium text-slate-100">{row.feature}</td>
                          <td className="bg-blue-500/10 px-5 py-2.5 font-mono text-[11.5px] font-semibold text-blue-200">
                            {row.included}
                          </td>
                          <td className="px-5 py-2.5 font-mono text-[11.5px] text-slate-400">
                            {row.later}
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {subTab === 'faq' && (
            <div className="mx-auto max-w-[820px] divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#0A0F24]">
              {PRICING_FAQS.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-white/[0.04] cursor-pointer"
                    >
                      <span className="text-[14px] font-semibold text-white">{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="px-6 pb-4 text-[13px] leading-relaxed text-slate-300">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
