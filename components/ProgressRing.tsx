type Props = {
  percent: number;
  size?: number;
  stroke?: number;
};

export function ProgressRing({ percent, size = 180, stroke = 16 }: Props) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${clamped}% complete`}
      >
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="#e5e5e5"
          strokeWidth={stroke}
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className="flex items-baseline">
          <span className="text-5xl font-black tabular-nums text-[var(--primary)] leading-none">
            {clamped}
          </span>
          <span className="text-2xl font-bold text-[var(--primary)] leading-none">%</span>
        </div>
        <span className="mt-1 text-xs uppercase tracking-wider text-[var(--border-strong)] font-bold">
          done
        </span>
      </div>
    </div>
  );
}
