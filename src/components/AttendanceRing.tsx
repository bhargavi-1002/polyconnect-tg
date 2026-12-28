'use client';

import { useEffect, useState } from 'react';
import { getAttendanceStatus } from '@/lib/attendance/config';

export function AttendanceRing({
  percentage,
  size = 148,
  animate = true,
}: {
  percentage: number;
  size?: number;
  animate?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const [displayValue, setDisplayValue] = useState(() => (animate ? 0 : clamped));

  useEffect(() => {
    if (!animate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync immediate value when animation disabled
      setDisplayValue(clamped);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(clamped);
      return;
    }

    let rafId = 0;
    const duration = 950;
    const start = performance.now();

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Number((clamped * eased).toFixed(2)));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(clamped);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clamped, animate]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayValue / 100) * circumference;
  const status = getAttendanceStatus(clamped);

  return (
    <div
      className="group relative flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-[1.03]"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Attendance ${clamped}%, status ${status.label}`}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id="attendance-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={status.ringStroke} />
            <stop offset="100%" stopColor={status.ringStroke} stopOpacity="0.72" />
          </linearGradient>
        </defs>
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
          r={radius - 9}
          fill="none"
          className="stroke-slate-100 dark:stroke-slate-800/60"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="url(#attendance-ring-grad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ filter: `drop-shadow(0 0 8px ${status.ringStroke}45)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
          {displayValue.toFixed(displayValue % 1 === 0 ? 0 : 2).replace(/\.00$/, '')}%
        </span>
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
          {status.label}
        </span>
      </div>
    </div>
  );
}
