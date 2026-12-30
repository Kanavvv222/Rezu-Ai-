interface SwissGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function SwissGauge({
  score,
  size = 112,
  strokeWidth = 9,
  label = 'ATS Score',
}: SwissGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  const strokeColor =
    clamped >= 80
      ? '#34D399'
      : clamped >= 62
      ? '#60A5FA'
      : clamped >= 45
      ? '#FBBF24'
      : '#FB7185';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="font-bold leading-none tracking-[-0.03em] text-white tabular-nums"
          style={{ fontSize: Math.round(size * 0.27) }}
        >
          {clamped}
        </span>
        {label && (
          <span
            className="mt-0.5 font-medium uppercase tracking-[0.06em] text-slate-400"
            style={{ fontSize: Math.max(8, Math.round(size * 0.085)) }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
