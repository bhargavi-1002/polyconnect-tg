'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

type CellStatus = 'Present' | 'Absent' | 'Holiday' | 'NoData';

interface CalendarCell {
  date: string;
  dayNum: number;
  dayLabel: string;
  status: CellStatus;
  inSemester: boolean;
  level: 0 | 1 | 2 | 3 | 4;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseUtcDate(ymd: string): Date | null {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function toYmd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getSquareClasses(cell: CalendarCell): string {
  if (!cell.inSemester) {
    return 'bg-transparent pointer-events-none text-transparent';
  }
  if (cell.status === 'Absent') {
    return 'bg-[#ebedf0] dark:bg-[#161b22] border border-rose-500 text-rose-700 dark:text-rose-300 font-semibold';
  }
  if (cell.status === 'Present') {
    switch (cell.level) {
      case 1:
        return 'bg-[#0e4429] text-white font-semibold';
      case 2:
        return 'bg-[#006d32] text-white font-semibold';
      case 3:
        return 'bg-[#26a641] text-emerald-950 font-semibold';
      case 4:
      default:
        return 'bg-[#39d353] text-emerald-950 font-semibold';
    }
  }
  // Holiday or NoData
  return 'bg-[#ebedf0] dark:bg-[#161b22] text-slate-600 dark:text-[#8b949e]';
}

function formatStatusText(status: CellStatus): string {
  switch (status) {
    case 'Present':
      return 'Present';
    case 'Absent':
      return 'Absent';
    case 'Holiday':
      return 'Holiday';
    case 'NoData':
      return 'No class / No data';
  }
}

export function AttendanceHeatmap({ daily }: { daily: DailyAttendanceItem[] }) {
  const [selected, setSelected] = useState<CalendarCell | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const { weeks, monthHeaders, presentCount, longestStreak } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    let totalPresent = 0;
    let minDate: Date | null = null;
    let maxDate: Date | null = null;

    for (const item of daily) {
      byDate.set(item.date, item);
      if (item.status === 'Present') totalPresent += 1;

      const parsed = parseUtcDate(item.date);
      if (parsed) {
        if (!minDate || parsed < minDate) minDate = parsed;
        if (!maxDate || parsed > maxDate) maxDate = parsed;
      }
    }

    const chronological = [...daily]
      .filter((d) => parseUtcDate(d.date) !== null)
      .sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    let best = 0;
    for (const item of chronological) {
      if (item.status === 'Present') {
        running += 1;
        if (running > best) best = running;
      } else if (item.status === 'Absent') {
        running = 0;
      }
    }

    if (!minDate || !maxDate) {
      return {
        weeks: [] as CalendarCell[][],
        monthHeaders: [] as { label: string; colIndex: number }[],
        presentCount: totalPresent,
        longestStreak: best,
      };
    }

    // Pad start to Sunday and end to Saturday
    const start = new Date(minDate);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());

    const end = new Date(maxDate);
    end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));

    const builtWeeks: CalendarCell[][] = [];
    const headers: { label: string; colIndex: number }[] = [];
    let lastMonth = -1;

    const cursor = new Date(start);
    let currentWeek: CalendarCell[] = [];

    while (cursor <= end) {
      const ymd = toYmd(cursor);
      const item = byDate.get(ymd);
      const dayOfWeek = cursor.getUTCDay();
      const month = cursor.getUTCMonth();

      if (dayOfWeek === 0 && month !== lastMonth && cursor <= maxDate) {
        headers.push({ label: MONTHS[month], colIndex: builtWeeks.length });
        lastMonth = month;
      }

      const status: CellStatus = item ? item.status : 'NoData';
      const level: 0 | 1 | 2 | 3 | 4 = status === 'Present' ? 4 : 0;

      currentWeek.push({
        date: ymd,
        dayNum: cursor.getUTCDate(),
        dayLabel: item?.day || WEEKDAYS[dayOfWeek],
        status,
        inSemester: cursor >= start && cursor <= end,
        level,
      });

      if (currentWeek.length === 7) {
        builtWeeks.push(currentWeek);
        currentWeek = [];
      }

      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    if (currentWeek.length > 0) {
      builtWeeks.push(currentWeek);
    }

    return {
      weeks: builtWeeks,
      monthHeaders: headers,
      presentCount: totalPresent,
      longestStreak: best,
    };
  }, [daily]);

  // Open on the latest week on narrow viewports
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weeks]);

  if (!daily || daily.length === 0 || weeks.length === 0) return null;

  return (
    <section aria-label="Attendance Calendar Heatmap" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          {presentCount} {presentCount === 1 ? 'day' : 'days'} present this semester
        </h3>
        {longestStreak >= 3 && (
          <span className="inline-flex items-center rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {longestStreak}-day best streak
          </span>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] p-4 sm:p-5 shadow-sm space-y-3">
        {/* Scrollable inside the card only */}
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="inline-block min-w-full">
            {/* Month Labels */}
            <div className="flex items-center pl-8 mb-1.5 text-[11px] font-medium text-slate-500 dark:text-[#8b949e]">
              {weeks.map((_, colIdx) => {
                const header = monthHeaders.find((h) => h.colIndex === colIdx);
                return (
                  <div key={colIdx} className="w-6 mr-1 shrink-0 text-left">
                    {header ? header.label : ''}
                  </div>
                );
              })}
            </div>

            <div className="flex">
              {/* Mon / Wed / Fri Labels */}
              <div className="flex flex-col gap-1 pr-2 text-[10px] font-medium text-slate-500 dark:text-[#8b949e] w-8 shrink-0">
                <span className="h-6 leading-6" />
                <span className="h-6 leading-6">Mon</span>
                <span className="h-6 leading-6" />
                <span className="h-6 leading-6">Wed</span>
                <span className="h-6 leading-6" />
                <span className="h-6 leading-6">Fri</span>
                <span className="h-6 leading-6" />
              </div>

              {/* Week Columns (fade in week by week) */}
              <div className="flex gap-1">
                {weeks.map((week, wIdx) => (
                  <div
                    key={wIdx}
                    className="flex flex-col gap-1 animate-reveal"
                    style={{ animationDelay: `${Math.min(wIdx * 30, 450)}ms` }}
                  >
                    {week.map((cell) => {
                      const statusText = formatStatusText(cell.status);
                      const isSelected = selected?.date === cell.date;
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          disabled={!cell.inSemester}
                          onClick={() => setSelected(cell)}
                          onMouseEnter={() => setSelected(cell)}
                          onFocus={() => setSelected(cell)}
                          title={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                          aria-label={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                          className={`flex items-center justify-center h-6 w-6 rounded-[4px] text-[10px] tabular-nums transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${getSquareClasses(
                            cell
                          )} ${isSelected ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                        >
                          {cell.inSemester ? cell.dayNum : ''}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Status Readout + GitHub-style Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#21262d] text-[11px]">
          <div
            aria-live="polite"
            className="min-h-[20px] text-slate-600 dark:text-[#8b949e]"
          >
            {selected ? (
              <span>
                <strong className="font-mono text-slate-900 dark:text-[#e6edf3]">
                  {selected.date}
                </strong>{' '}
                ({selected.dayLabel}) —{' '}
                <strong
                  className={
                    selected.status === 'Present'
                      ? 'text-emerald-600 dark:text-[#39d353]'
                      : selected.status === 'Absent'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-[#8b949e]'
                  }
                >
                  {formatStatusText(selected.status)}
                </strong>
              </span>
            ) : (
              <span>Tap, hover, or focus a date square to see details</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 text-slate-500 dark:text-[#8b949e]">
            <div className="inline-flex items-center gap-1">
              <span>Less</span>
              <span className="h-3 w-3 rounded-[2px] bg-[#ebedf0] dark:bg-[#161b22]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#0e4429]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#006d32]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#26a641]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#39d353]" />
              <span>More</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-[2px] bg-[#ebedf0] dark:bg-[#161b22] border border-rose-500" />
              <span>Absent</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
