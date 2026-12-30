import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import {
  COUNTRIES_PRICING,
  getCountryPricing,
  type CountryCode,
} from '../lib/pricing';

interface CountryCurrencySelectorProps {
  countryCode: CountryCode;
  onChange: (code: CountryCode) => void;
  compact?: boolean;
}

export function CountryCurrencySelector({
  countryCode,
  onChange,
  compact = false,
}: CountryCurrencySelectorProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = getCountryPricing(countryCode);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#0A0F24] text-slate-100 transition-colors hover:border-blue-400/45 hover:bg-[#101836] cursor-pointer whitespace-nowrap ${
          compact ? 'px-2.5 py-1.5 text-[12px]' : 'px-3 py-2 text-[12.5px]'
        }`}
      >
        <Globe className="h-3.5 w-3.5 shrink-0 text-blue-300" />
        <span aria-hidden="true">{active.flag}</span>
        <span className="font-semibold text-white">
          {compact ? active.code : active.name}
        </span>
        <span className="font-mono text-[11px] font-semibold text-blue-300">
          {active.currency}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select country and currency"
          className="thin-scroll absolute right-0 z-40 mt-2 max-h-[320px] w-[270px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0F24] p-1.5 shadow-2xl shadow-black/60 backdrop-blur-md"
        >
          <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            Select Country &amp; Currency
          </p>
          {COUNTRIES_PRICING.map((item) => {
            const selected = item.code === countryCode;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(item.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-blue-500/18 text-white ring-1 ring-inset ring-blue-400/35'
                    : 'text-slate-200 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="text-[16px] leading-none" aria-hidden="true">
                    {item.flag}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold leading-tight">
                      {item.name}
                    </p>
                    <p className="text-[10.5px] text-slate-400">
                      {item.provider === 'razorpay' ? 'Razorpay · UPI & Cards' : 'Stripe · Global Cards'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-blue-300">
                    {item.currency}
                  </span>
                  {selected && <Check className="h-3.5 w-3.5 text-blue-400" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
