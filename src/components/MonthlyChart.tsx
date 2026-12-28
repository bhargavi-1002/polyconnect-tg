'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

type SeriesKey = 'workingDays' | 'attendedDays' | 'absentDays' | 'halfPresentDays' | 'errorDays';

interface SeriesConfig {
  key: SeriesKey;
  label: string;
  color: string;
  gradient: string;
}

const SERIES: SeriesConfig[] = [
  {
    key: 'workingDays',
    label: 'Working Days',
    color: '#64748b',
    gradient: 'linear-gradient(180deg, #94a3b8 0%, #64748b 100%)',
  },
  {
    key: 'attendedDays',
    label: 'Present',
    color: '#4ade80',
    gradient: 'linear-gradient(180deg, #86efac 0%, #4ade80 100%)',
  },
  {
    key: 'absentDays',
    label: 'Absent',
    color: '#fb7185',
    gradient: 'linear-gradient(180deg, #fda4af 0%, #fb7185 100%)',
  },
  {
    key: 'halfPresentDays',
    label: 'Half Present',
    color: '#fbbf24',
    gradient: 'linear-gradient(180deg, #fde68a 0%, #fbbf24 100%)',
  },
  {
    key: 'errorDays',
    label: 'Error',
    color: '#c084fc',
    gradient: 'linear-gradient(180deg, #d8b4fe 0%, #c084fc 100%)',
  },
];

function getMonthSeriesValue(item: MonthlyAttendanceItem, key: SeriesKey): number {
  switch (key) {
    case 'workingDays':
      return item.workingDays;
    case 'attendedDays':
      return item.attendedDays;
    case 'absentDays':
      return typeof item.absentDays === 'number'
        ? item.absentDays
        : Math.max(0, item.workingDays - item.attendedDays);
    case 'halfPresentDays':
      return typeof item.halfPresentDays === 'number' ? item.halfPresentDays : 0;
    case 'errorDays':
      return typeof item.errorDays === 'number' ? item.errorDays : 0;
  }
}

export function MonthlyChart({
  data,
  absentNote,
}: {
  data: MonthlyAttendanceItem[];
  absentNote?: string | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });
  const [hiddenSeries, setHiddenSeries] = useState<Set<SeriesKey>>(new Set());
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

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

  const visibleSeries = useMemo(
    () => SERIES.filter((s) => !hiddenSeries.has(s.key)),
    [hiddenSeries]
  );

  const maxValue = useMemo(() => {
    let max = 0;
    for (const item of data) {
      for (const s of visibleSeries) {
        const val = getMonthSeriesValue(item, s.key);
        if (val > max) max = val;
      }
    }
    // Round up to a clean multiple of 5 (minimum 10 for readable grid lines)
    return Math.max(10, Math.ceil(max / 5) * 5);
  }, [data, visibleSeries]);

  if (!data || data.length === 0) return null;

  function toggleSeries(key: SeriesKey) {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const activeItem = activeMonth ? data.find((d) => d.month === activeMonth) ?? null : null;
  const gridTicks = [maxValue, Math.round(maxValue * 0.75), Math.round(maxValue * 0.5), Math.round(maxValue * 0.25), 0];

  return (
    <section
      ref={containerRef}
      aria-label="Student Attendance Summary"
      className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Student Attendance Summary
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Tap a legend item to toggle • Tap or hover a month for details
        </span>
      </div>

      {/* Interactive Wrapping Legend */}
      <div
        role="group"
        aria-label="Chart series legend"
        className="flex flex-wrap items-center gap-2"
      >
        {SERIES.map((s) => {
          const isHidden = hiddenSeries.has(s.key);
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={!isHidden}
              onClick={() => toggleSeries(s.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-opacity ${
                isHidden
                  ? 'opacity-40 border-slate-200 dark:border-slate-800 text-slate-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chart Area (scrolls horizontally inside card on narrow phones) */}
      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-max sm:min-w-full pt-5">
          {/* Faint Y-axis Grid Lines */}
          <div className="relative h-56 flex">
            <div className="flex flex-col justify-between pr-3 text-[11px] tabular-nums text-slate-400 dark:text-slate-500 select-none w-9 shrink-0 text-right">
              {gridTicks.map((tick, idx) => (
                <span key={idx} className="leading-none -translate-y-1">
                  {tick}
                </span>
              ))}
            </div>

            <div className="relative flex-1">
              {/* Background horizontal dashed lines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col justify-between pointer-events-none"
              >
                {gridTicks.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-full border-t ${
                      idx === gridTicks.length - 1
                        ? 'border-slate-200 dark:border-slate-700'
                        : 'border-dashed border-slate-200/70 dark:border-slate-800'
                    }`}
                  />
                ))}
              </div>

              {/* Grouped Month Columns */}
              <div className="relative z-10 h-full flex items-end justify-around gap-3 px-2">
                {data.map((item, monthIdx) => {
                  const isActive = activeMonth === item.month;
                  const delayMs = monthIdx * 70;

                  return (
                    <button
                      key={item.month}
                      type="button"
                      onClick={() => setActiveMonth(item.month)}
                      onMouseEnter={() => setActiveMonth(item.month)}
                      onFocus={() => setActiveMonth(item.month)}
                      aria-label={`${item.month}: ${item.workingDays} working days, ${item.attendedDays} present, ${getMonthSeriesValue(item, 'absentDays')} absent`}
                      className={`group relative h-full min-w-[82px] sm:min-w-[92px] flex-1 flex items-end justify-center gap-1 rounded-xl px-1.5 pt-2 transition-colors focus:outline-none ${
                        isActive ? 'bg-slate-100/70 dark:bg-slate-800/50' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      {visibleSeries.map((s) => {
                        const val = getMonthSeriesValue(item, s.key);
                        const heightPct = val > 0 ? Math.max(4, (val / maxValue) * 100) : 0;

                        return (
                          <div
                            key={s.key}
                            className="relative h-full flex-1 max-w-[14px] flex flex-col justify-end items-center"
                          >
                            {val > 0 && (
                              <span
                                className={`text-[10px] font-semibold tabular-nums mb-1 transition-opacity duration-500 ${
                                  hasEntered ? 'opacity-100' : 'opacity-0'
                                } text-slate-700 dark:text-slate-300`}
                                style={{ transitionDelay: `${delayMs}ms` }}
                              >
                                {val}
                              </span>
                            )}
                            <div
                              className="w-full rounded-t-md transition-[height] duration-[800ms] ease-out"
                              style={{
                                height: hasEntered ? `${heightPct}%` : '0%',
                                background: s.gradient,
                                transitionDelay: `${delayMs}ms`,
                              }}
                            />
                          </div>
                        );
                      })}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Month X-Axis Labels */}
          <div className="flex pl-9 pt-2">
            <div className="flex-1 flex justify-around gap-3 px-2">
              {data.map((item) => (
                <div
                  key={item.month}
                  className="min-w-[82px] sm:min-w-[92px] flex-1 text-center text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  {item.month}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Tooltip Bar (All 5 values for tapped/hovered month) */}
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-xs"
      >
        {activeItem ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-slate-900 dark:text-slate-50">{activeItem.month}</strong>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
              {SERIES.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.label}:</span>
                  <strong>{getMonthSeriesValue(activeItem, s.key)}</strong>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Tap, hover, or focus any month to inspect all five values.
          </span>
        )}
      </div>

      {absentNote && (
        <p className="text-xs font-medium text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded-xl px-3.5 py-2.5">
          {absentNote}
        </p>
      )}

      {/* Screen-reader full text summary */}
      <ul className="sr-only">
        {data.map((item) => (
          <li key={item.month}>
            {item.month}: {item.workingDays} working days, {item.attendedDays} present,{' '}
            {getMonthSeriesValue(item, 'absentDays')} absent,{' '}
            {getMonthSeriesValue(item, 'halfPresentDays')} half present,{' '}
            {getMonthSeriesValue(item, 'errorDays')} error.
          </li>
        ))}
      </ul>
    </section>
  );
}
