interface BrandMarkProps {
  onClick?: () => void;
  variant?: 'light' | 'dark';
}

export function BrandMark({ onClick, variant = 'light' }: BrandMarkProps) {
  const isDark = variant === 'dark';
  const inner = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border shadow-sm ${
          isDark ? 'border-white/15 bg-slate-950' : 'border-slate-200 bg-slate-900'
        }`}
      >
        <img
          src="/assets/aistudio/image_69333b7a.png"
          alt="ResuAi"
          className="h-full w-full object-cover"
        />
      </span>
      <span
        className={`text-[16px] font-bold tracking-[-0.025em] ${
          isDark ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        Resu<span className={isDark ? 'text-[#60A5FA]' : 'text-[#1E40AF]'}>Ai</span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus:outline-none cursor-pointer"
        aria-label="ResuAi Home"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
