'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

interface MonthlyCounts {
  workingDays: number;
  present: number;
  absent: number;
  halfPresent: number;
  error: number;
}

function getCounts(item: MonthlyAttendanceItem): MonthlyCounts {
  const present = Math.max(0, item.attendedDays);
  const absent =
    typeof item.absentDays === 'number'
      ? Math.max(0, item.absentDays)
      : Math.max(0, item.workingDays - present);
  const halfPresent = typeof item.halfPresentDays === 'number' ? Math.max(0, item.halfPresentDays) : 0;
  const error = typeof item.errorDays === 'number' ? Math.max(0, item.errorDays) : 0;
  return {
    workingDays: Math.max(0, item.workingDays),
    present,
    absent,
    halfPresent,
    error,
  };
}

function useCountUp(target: number, active: boolean, reducedMotion: boolean, delayMs: number, durationMs = 700) {
  const [value, setValue] = useState(() => (reducedMotion ? target : 0));

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    if (!active) {
      return;
    }

    let rafId = 0;
    const timeoutId = window.setTimeout(() => {
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(target * eased);
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      cancelAnimationFrame(rafId);
    };
  }, [target, active, reducedMotion, delayMs, durationMs]);

  return reducedMotion ? target : value;
}

function CapsuleBar({
  item,
  index,
  maxWorkingDays,
  isSelected,
  hasSelection,
  hasEntered,
  reducedMotion,
  onSelect,
}: {
  item: MonthlyAttendanceItem;
  index: number;
  maxWorkingDays: number;
  isSelected: boolean;
  hasSelection: boolean;
  hasEntered: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
}) {
  const counts = getCounts(item);
  const barUnitHeight = counts.workingDays > 0 ? counts.workingDays : counts.error;
  const heightPct = maxWorkingDays > 0 ? Math.max(18, Math.round((barUnitHeight / maxWorkingDays) * 100)) : 20;

  const totalSegments = counts.present + counts.absent + counts.halfPresent + counts.error;
  const presentShare = totalSegments > 0 ? (counts.present / totalSegments) * 100 : 0;
  const absentShare = totalSegments > 0 ? (counts.absent / totalSegments) * 100 : 0;
  const halfShare = totalSegments > 0 ? (counts.halfPresent / totalSegments) * 100 : 0;
  const errorShare = totalSegments > 0 ? (counts.error / totalSegments) * 100 : 0;

  const delayMs = reducedMotion ? 0 : index * 120;
  const animatedPct = useCountUp(item.percentage, hasEntered, reducedMotion, delayMs);

  const dimmed = hasSelection && !isSelected;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      aria-label={`${item.month}: ${item.percentage.toFixed(1)}%, ${counts.present} present, ${counts.absent} absent, ${counts.halfPresent} half present, ${counts.error} error`}
      className={`group flex flex-col items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-2xl px-1.5 py-2 transition-opacity duration-300 ${
        dimmed ? 'opacity-55 hover:opacity-85' : 'opacity-100'
      }`}
    >
      {/* Month percentage above bar */}
      <span
        className={`text-sm sm:text-base font-extrabold tabular-nums mb-2 transition-colors duration-200 ${
          isSelected ? 'text-white' : 'text-slate-200 group-hover:text-white'
        }`}
      >
        {Math.round(animatedPct)}%
      </span>

      {/* Fixed track for capsule bar */}
      <div className="h-44 sm:h-48 flex items-end justify-center">
        <div
          style={{
            height: `${heightPct}%`,
            transform: hasEntered ? 'scaleY(1)' : 'scaleY(0)',
            transformOrigin: 'bottom',
            transition: reducedMotion
              ? 'none'
              : `transform 650ms cubic-bezier(0.34, 1.56, 0.64, 1) ${delayMs}ms, box-shadow 250ms ease`,
          }}
          className={`w-14 sm:w-[68px] rounded-[999px] overflow-hidden flex flex-col-reverse bg-white/5 ${
            isSelected
              ? 'ring-2 ring-white/50 shadow-[0_0_26px_rgba(129,140,248,0.5)]'
              : 'ring-1 ring-white/10'
          }`}
        >
          {presentShare > 0 && (
            <div
              style={{ height: `${presentShare}%`, backgroundColor: '#4ade80' }}
              className="w-full"
            />
          )}
          {absentShare > 0 && (
            <div
              style={{ height: `${absentShare}%`, backgroundColor: '#fb7185' }}
              className="w-full"
            />
          )}
          {halfShare > 0 && (
            <div
              style={{ height: `${halfShare}%`, backgroundColor: '#fbbf24' }}
              className="w-full"
            />
          )}
          {errorShare > 0 && (
            <div
              style={{ height: `${errorShare}%`, backgroundColor: '#c084fc' }}
              className="w-full"
            />
          )}
        </div>
      </div>

      {/* Month label below bar */}
      <span
        className={`mt-3 text-xs font-semibold tracking-wide transition-colors duration-200 ${
          isSelected ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
        }`}
      >
        {item.month}
      </span>
    </button>
  );
}

export function MonthlyChart({
  data,
  overallPercentage,
  note,
}: {
  data: MonthlyAttendanceItem[];
  overallPercentage?: number;
  note?: string | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });

  // Only keep months with actual data (no empty future months)
  const activeMonths = useMemo(
    () =>
      (data ?? []).filter((m) => {
        const c = getCounts(m);
        return c.workingDays > 0 || c.error > 0;
      }),
    [data]
  );

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  useEffect(() => {
    if (hasEntered) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered]);

  const effectiveSelected = useMemo(() => {
    if (selectedMonth && activeMonths.some((m) => m.month === selectedMonth)) {
      return selectedMonth;
    }
    return activeMonths.length > 0 ? activeMonths[activeMonths.length - 1].month : null;
  }, [selectedMonth, activeMonths]);

  const selectedItem = useMemo(
    () => activeMonths.find((m) => m.month === effectiveSelected) ?? activeMonths[activeMonths.length - 1] ?? null,
    [activeMonths, effectiveSelected]
  );

  const maxWorkingDays = useMemo(() => {
    let max = 0;
    for (const m of activeMonths) {
      const c = getCounts(m);
      const val = c.workingDays > 0 ? c.workingDays : c.error;
      if (val > max) max = val;
    }
    return Math.max(1, max);
  }, [activeMonths]);

  const displayOverall = useMemo(() => {
    if (typeof overallPercentage === 'number' && Number.isFinite(overallPercentage)) {
      return overallPercentage;
    }
    const totalW = activeMonths.reduce((acc, m) => acc + m.workingDays, 0);
    const totalP = activeMonths.reduce((acc, m) => acc + m.attendedDays, 0);
    return totalW > 0 ? Math.round((totalP / totalW) * 10000) / 100 : 0;
  }, [overallPercentage, activeMonths]);

  const monthDelta = useMemo(() => {
    if (activeMonths.length < 2) return null;
    const latest = activeMonths[activeMonths.length - 1];
    const prev = activeMonths[activeMonths.length - 2];
    return Math.round((latest.percentage - prev.percentage) * 10) / 10;
  }, [activeMonths]);

  if (activeMonths.length === 0 || !selectedItem) return null;

  const selectedCounts = getCounts(selectedItem);

  return (
    <section
      ref={containerRef}
      aria-label="Student Attendance Summary"
      className="rounded-[28px] bg-[#0f1020] text-white p-5 sm:p-7 shadow-xl space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Student Attendance Summary
          </h3>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight text-white">
              {displayOverall.toFixed(1)}%
            </span>
            {monthDelta !== null && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                  monthDelta > 0
                    ? 'bg-[#4ade80]/15 text-[#4ade80]'
                    : monthDelta < 0
                      ? 'bg-[#fb7185]/15 text-[#fb7185]'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {monthDelta > 0 ? `+${monthDelta.toFixed(1)}%` : `${monthDelta.toFixed(1)}%`} vs last month
              </span>
            )}
          </div>
        </div>

        <span className="text-xs font-medium text-slate-400">
          Selected: <strong className="text-white">{selectedItem.month}</strong> ({selectedCounts.workingDays} working days)
        </span>
      </div>

      {/* Capsule Bars (no grid lines, no y-axis) */}
      <div className="overflow-x-auto pb-1">
        <div className="flex items-end justify-start sm:justify-around gap-4 sm:gap-6 min-w-max px-1">
          {activeMonths.map((item, idx) => (
            <CapsuleBar
              key={item.month}
              item={item}
              index={idx}
              maxWorkingDays={maxWorkingDays}
              isSelected={item.month === effectiveSelected}
              hasSelection={Boolean(effectiveSelected)}
              hasEntered={hasEntered}
              reducedMotion={reducedMotion}
              onSelect={() => setSelectedMonth(item.month)}
            />
          ))}
        </div>
      </div>

      {/* 4 Large Colour Tiles for Selected Month */}
      <div
        aria-live="polite"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <div className="rounded-2xl bg-[#4ade80]/15 border border-[#4ade80]/30 p-3.5 sm:p-4 transition-all duration-300">
          <p className="text-xs font-semibold text-[#4ade80]">Present</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 text-white">
            {selectedCounts.present}
          </p>
        </div>

        <div className="rounded-2xl bg-[#fb7185]/15 border border-[#fb7185]/30 p-3.5 sm:p-4 transition-all duration-300">
          <p className="text-xs font-semibold text-[#fb7185]">Absent</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 text-white">
            {selectedCounts.absent}
          </p>
        </div>

        <div className="rounded-2xl bg-[#fbbf24]/15 border border-[#fbbf24]/30 p-3.5 sm:p-4 transition-all duration-300">
          <p className="text-xs font-semibold text-[#fbbf24]">Half Present</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 text-white">
            {selectedCounts.halfPresent}
          </p>
        </div>

        <div className="rounded-2xl bg-[#c084fc]/15 border border-[#c084fc]/30 p-3.5 sm:p-4 transition-all duration-300">
          <p className="text-xs font-semibold text-[#c084fc]">Error</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 text-white">
            {selectedCounts.error}
          </p>
        </div>
      </div>

      {note && (
        <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-400/20 rounded-xl px-3.5 py-2.5">
          {note}
        </p>
      )}

      {/* Screen-reader accessible summary */}
      <ul className="sr-only">
        {activeMonths.map((item) => {
          const c = getCounts(item);
          return (
            <li key={item.month}>
              {item.month}: {item.percentage.toFixed(1)}%, {c.present} present, {c.absent} absent, {c.halfPresent} half present, {c.error} error, {c.workingDays} working days.
            </li>
          );
        })}
      </ul>
    </section>
  );
}
