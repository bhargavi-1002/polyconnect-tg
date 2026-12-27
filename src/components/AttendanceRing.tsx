'use client';

import { getAttendanceStatus } from '@/lib/attendance/config';

export function AttendanceRing({
  percentage,
  size = 140,
}: {
  percentage: number;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const status = getAttendanceStatus(clamped);

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Attendance ${clamped}%, status ${status.label}`}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-800"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={status.ringStroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {status.label}
        </span>
      </div>
    </div>
  );
}
