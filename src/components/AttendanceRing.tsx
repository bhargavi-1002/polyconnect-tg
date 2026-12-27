'use client';

export function AttendanceRing({
  percentage,
  size = 136,
}: {
  percentage: number;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#16A37B' : clamped >= 65 ? '#D97706' : '#DC2626';

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#E7EAF0"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-[#697386]">Overall</span>
      </div>
    </div>
  );
}
