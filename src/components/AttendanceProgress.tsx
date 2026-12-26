'use client';

import type { AttendanceStatusType } from '@/lib/calculations/attendance';

export function AttendanceProgress({
  percentage,
  status,
  condonationMinPct,
  normalThresholdPct,
}: {
  percentage: number;
  status: AttendanceStatusType;
  condonationMinPct: number | null;
  normalThresholdPct: number;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    status === 'normal_eligible'
      ? '#10b981'
      : status === 'below_normal_condonation' || status === 'below_normal_unverified'
        ? '#f59e0b'
        : status === 'below_condonation'
          ? '#ef4444'
          : '#94a3b8';

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative h-32 w-32 flex items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-slate-200 dark:text-slate-800"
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
          <span className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {clamped}%
          </span>
          <span className="text-[10px] font-medium text-slate-500">Estimated</span>
        </div>
      </div>

      <div className="w-full flex justify-between text-[10px] text-slate-400 px-1">
        <span>0%</span>
        {condonationMinPct !== null && <span>{condonationMinPct}% Condonation</span>}
        <span>{normalThresholdPct}% Normal</span>
        <span>100%</span>
      </div>
    </div>
  );
}
