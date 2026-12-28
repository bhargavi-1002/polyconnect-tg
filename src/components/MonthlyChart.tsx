'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

function useCountUp(target: number, active: boolean, delayMs: number, reducedMotion: boolean) {
  const [value, setValue] = useState(() => (reducedMotion ? target : 0));

  useEffect(() => {
    if (!active) return;
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- snap immediately under reduced motion
      setValue(target);
      return;
    }

    let rafId = 0;
    const duration = 650;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      function frame(now: number) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(target * eased * 10) / 10);
        if (progress < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          setValue(target);
        }
      }
      rafId = requestAnimationFrame(frame);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(rafId);
    };
  }, [target, active, delayMs, reducedMotion]);

  return value;
}

function CapsuleBar({
  item,
  index,
  maxTotal,
  hasEntered,
  reducedMotion,
  isSelected,
  hasSelection,
  onSelect,
}: {
  item: MonthlyAttendanceItem;
  index: number;
  maxTotal: number;
  hasEntered: boolean;
  reducedMotion: boolean;
  isSelected: boolean;
  hasSelection: boolean;
  onSelect: () => void;
}) {
  const delayMs = index * 120;
  const displayPct = useCountUp(item.percentage, hasEntered, delayMs, reducedMotion);

  const present = item.attendedDays;
  const absent =
    typeof item.absentDays === 'number'
      ? item.absentDays
      : Math.max(0, item.workingDays - item.attendedDays);
  const half = typeof item.halfPresentDays === 'number' ? item.halfPresentDays : 0;
  const err = typeof item.errorDays === 'number' ? item.errorDays : 0;
  const total = present + absent + half + err;

  const barHeightPct = maxTotal > 0 && total > 0 ? Math.max(12, (total / maxTotal) * 100) : 0;

  const segPresent = total > 0 ? (present / total) * 100 : 0;
  const segAbsent = total > 0 ? (absent / total) * 100 : 0;
  const segHalf = total > 0 ? (half / total) * 100 : 0;
  const segErr = total > 0 ? (err / total) * 100 : 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      onFocus={onSelect}
      aria-pressed={isSelected}
      aria-label={`${item.month}: ${item.percentage}%, ${present} present, ${absent} absent, ${half} half present, ${err} error`}
      className={`group flex flex-col items-center gap-3 shrink-0 focus:outline-none transition-opacity duration-300 ${
        hasSelection && !isSelected ? 'opacity-55 hover:opacity-85' : 'opacity-100'
      }`}
    >
      {/* Month Percentage Above Bar */}
      <span className="text-lg sm:text-xl font-extrabold tabular-nums text-white tracking-tight">
        {displayPct.toFixed(displayPct % 1 === 0 ? 0 : 1)}%
      </span>

      {/* Wide Capsule Bar (56-64px) */}
      <div className="relative h-44 w-14 sm:w-16 flex items-end justify-center">
        <div
          className={`w-full rounded-[24px] overflow-hidden flex flex-col-reverse origin-bottom transition-[height,box-shadow] duration-700 ${
            isSelected
              ? 'ring-2 ring-white/50 shadow-[0_0_24px_rgba(74,222,128,0.28)]'
              : 'group-hover:ring-1 group-hover:ring-white/25'
          }`}
          style={{
            height: hasEntered ? `${barHeightPct}%` : '0%',
            transitionTimingFunction: reducedMotion
              ? 'linear'
              : 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            transitionDelay: reducedMotion ? '0ms' : `${delayMs}ms`,
          }}
        >
          {present > 0 && (
            <div style={{ height: `${segPresent}%`, backgroundColor: '#4ade80' }} />
          )}
          {absent > 0 && (
            <div style={{ height: `${segAbsent}%`, backgroundColor: '#fb7185' }} />
          )}
          {half > 0 && (
            <div style={{ height: `${segHalf}%`, backgroundColor: '#fbbf24' }} />
          )}
          {err > 0 && (
            <div style={{ height: `${segErr}%`, backgroundColor: '#c084fc' }} />
          )}
        </div>
      </div>

      {/* Month Name Below */}
      <span
        className={`text-xs font-semibold transition-colors ${
          isSelected ? 'text-white' : 'text-slate-400'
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
  const [hasEntered, setHasEntered] = useState(reducedMotion);

  // Filter out empty future months
  const activeMonths = useMemo(
    () =>
      data.filter(
        (m) =>
          m.workingDays > 0 ||
          m.attendedDays > 0 ||
          (m.absentDays ?? 0) > 0 ||
          (m.halfPresentDays ?? 0) > 0 ||
          (m.errorDays ?? 0) > 0
      ),
    [data]
  );

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() =>
    activeMonths.length > 0 ? activeMonths[activeMonths.length - 1].month : ''
  );

  useEffect(() => {
    if (hasEntered) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered]);

  if (!activeMonths || activeMonths.length === 0) return null;

  const selectedItem =
    activeMonths.find((m) => m.month === selectedMonthKey) ??
    activeMonths[activeMonths.length - 1];

  const maxTotal = activeMonths.reduce((max, m) => {
    const t =
      m.attendedDays +
      (typeof m.absentDays === 'number'
        ? m.absentDays
        : Math.max(0, m.workingDays - m.attendedDays)) +
      (m.halfPresentDays ?? 0) +
      (m.errorDays ?? 0);
    return Math.max(max, t);
  }, 1);

  const computedOverall =
    typeof overallPercentage === 'number'
      ? overallPercentage
      : (() => {
          const sumW = activeMonths.reduce((s, m) => s + m.workingDays, 0);
          const sumP = activeMonths.reduce((s, m) => s + m.attendedDays, 0);
          return sumW > 0 ? Math.round((sumP / sumW) * 10000) / 100 : 0;
        })();

  const deltaFromLast =
    activeMonths.length >= 2
      ? Math.round(
          (activeMonths[activeMonths.length - 1].percentage -
            activeMonths[activeMonths.length - 2].percentage) *
            10
        ) / 10
      : null;

  const selPresent = selectedItem.attendedDays;
  const selAbsent =
    typeof selectedItem.absentDays === 'number'
      ? selectedItem.absentDays
      : Math.max(0, selectedItem.workingDays - selectedItem.attendedDays);
  const selHalf = typeof selectedItem.halfPresentDays === 'number' ? selectedItem.halfPresentDays : 0;
  const selError = typeof selectedItem.errorDays === 'number' ? selectedItem.errorDays : 0;

  return (
    <section
      ref={containerRef}
      aria-label="Student Attendance Summary"
      className="rounded-[28px] bg-[#0f1020] text-white p-5 sm:p-7 shadow-lg space-y-6"
    >
      {/* Header: Title + Large Overall % + Change Chip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
            Student Attendance Summary
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight text-white">
              {computedOverall}%
            </span>
            {deltaFromLast !== null && (
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  deltaFromLast >= 0
                    ? 'bg-[#4ade80]/15 text-[#4ade80]'
                    : 'bg-[#fb7185]/15 text-[#fb7185]'
                }`}
              >
                {deltaFromLast >= 0 ? `+${deltaFromLast}%` : `${deltaFromLast}%`} vs last month
              </span>
            )}
          </div>
        </div>
        <span className="text-xs text-slate-400">Tap a month to inspect counts</span>
      </div>

      {note && (
        <p
          role="note"
          className="rounded-2xl bg-white/5 px-4 py-3 text-xs text-amber-200 leading-relaxed"
        >
          {note}
        </p>
      )}

      {/* Capsule Bars (scrolls inside card on narrow phones) */}
      <div className="overflow-x-auto pb-1">
        <div className="flex items-end justify-around gap-5 sm:gap-8 min-w-max sm:min-w-full pt-2 px-2">
          {activeMonths.map((item, idx) => (
            <CapsuleBar
              key={item.month}
              item={item}
              index={idx}
              maxTotal={maxTotal}
              hasEntered={hasEntered}
              reducedMotion={reducedMotion}
              isSelected={selectedItem.month === item.month}
              hasSelection={Boolean(selectedItem)}
              onSelect={() => setSelectedMonthKey(item.month)}
            />
          ))}
        </div>
      </div>

      {/* 4 Large Colour Tiles for Selected Month */}
      <div
        aria-live="polite"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 transition-opacity duration-300"
      >
        <div className="rounded-2xl bg-[#4ade80] text-[#052e16] p-4 transition-all duration-300">
          <p className="text-xs font-bold opacity-80">Present</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">{selPresent}</p>
        </div>

        <div className="rounded-2xl bg-[#fb7185] text-[#4c0519] p-4 transition-all duration-300">
          <p className="text-xs font-bold opacity-80">Absent</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">{selAbsent}</p>
        </div>

        <div className="rounded-2xl bg-[#fbbf24] text-[#451a03] p-4 transition-all duration-300">
          <p className="text-xs font-bold opacity-80">Half Present</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">{selHalf}</p>
        </div>

        <div className="rounded-2xl bg-[#c084fc] text-[#3b0764] p-4 transition-all duration-300">
          <p className="text-xs font-bold opacity-80">Error</p>
          <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">{selError}</p>
        </div>
      </div>

      {/* Screen-reader text summary */}
      <ul className="sr-only">
        {activeMonths.map((m) => (
          <li key={m.month}>
            {m.month}: {m.percentage}%, {m.attendedDays} present,{' '}
            {typeof m.absentDays === 'number' ? m.absentDays : Math.max(0, m.workingDays - m.attendedDays)}{' '}
            absent, {m.halfPresentDays ?? 0} half present, {m.errorDays ?? 0} error.
          </li>
        ))}
      </ul>
    </section>
  );
}
