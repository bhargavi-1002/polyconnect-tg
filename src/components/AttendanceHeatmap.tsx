'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

type CellStatus = 'Present' | 'Absent' | 'Holiday' | 'NoClass' | 'NoRecord';

interface CalendarCell {
  date: string;
  dayLabel: string;
  status: CellStatus;
  inSemester: boolean;
}

// Monday-first rows (0 = Mon ... 6 = Sun)
const MON_FIRST_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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

/** Monday = 0, Tuesday = 1, ..., Sunday = 6 */
function getMonFirstWeekday(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

function getCellStyle(status: CellStatus, inSemester: boolean): string {
  if (!inSemester) return 'bg-transparent pointer-events-none';
  switch (status) {
    case 'Present':
      return 'bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white';
    case 'Absent':
      return 'bg-rose-500 hover:bg-rose-600 dark:bg-rose-500 dark:hover:bg-rose-400 text-white';
    case 'Holiday':
    case 'NoClass':
      return 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200';
    case 'NoRecord':
    default:
      return 'border border-slate-300 dark:border-slate-700 bg-transparent hover:border-indigo-500';
  }
}

function formatStatusText(status: CellStatus): string {
  switch (status) {
    case 'Present':
      return 'Present';
    case 'Absent':
      return 'Absent';
    case 'Holiday':
      return 'Holiday';
    case 'NoClass':
      return 'No class / Weekend';
    case 'NoRecord':
      return 'No record / Future date';
  }
}

export function AttendanceHeatmap({ daily }: { daily: DailyAttendanceItem[] }) {
  const [selected, setSelected] = useState<CalendarCell | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const { weeks, monthHeaders, stats } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    let presentDays = 0;
    let absentDays = 0;
    let minDate: Date | null = null;
    let maxDate: Date | null = null;

    for (const item of daily) {
      byDate.set(item.date, item);
      if (item.status === 'Present') presentDays += 1;
      else if (item.status === 'Absent') absentDays += 1;

      const parsed = parseUtcDate(item.date);
      if (parsed) {
        if (!minDate || parsed < minDate) minDate = parsed;
        if (!maxDate || parsed > maxDate) maxDate = parsed;
      }
    }

    if (!minDate || !maxDate) {
      return {
        weeks: [] as CalendarCell[][],
        monthHeaders: [] as { label: string; colIndex: number }[],
        stats: { presentDays, absentDays, currentStreak: 0, longestStreak: 0 },
      };
    }

    // Calculate streaks chronologically across real dates, skipping Holidays
    const chronological = [...daily]
      .filter((d) => parseUtcDate(d.date) !== null)
      .sort((a, b) => a.date.localeCompare(b.date));

    let runningStreak = 0;
    let longestStreak = 0;
    for (const item of chronological) {
      if (item.status === 'Present') {
        runningStreak += 1;
        if (runningStreak > longestStreak) longestStreak = runningStreak;
      } else if (item.status === 'Absent') {
        runningStreak = 0;
      }
      // Holiday is skipped (preserves runningStreak)
    }
    const currentStreak = runningStreak;

    // Pad start to Monday and end to Sunday of the semester range
    const start = new Date(minDate);
    start.setUTCDate(start.getUTCDate() - getMonFirstWeekday(start));

    const end = new Date(maxDate);
    end.setUTCDate(end.getUTCDate() + (6 - getMonFirstWeekday(end)));

    const builtWeeks: CalendarCell[][] = [];
    const headers: { label: string; colIndex: number }[] = [];
    let lastMonth = -1;

    const cursor = new Date(start);
    let currentWeek: CalendarCell[] = [];

    while (cursor <= end) {
      const ymd = toYmd(cursor);
      const item = byDate.get(ymd);
      const inRange = cursor >= minDate && cursor <= maxDate;
      const monIdx = getMonFirstWeekday(cursor);
      const month = cursor.getUTCMonth();

      if (monIdx === 0 && month !== lastMonth && cursor <= maxDate) {
        headers.push({ label: MONTHS[month], colIndex: builtWeeks.length });
        lastMonth = month;
      }

      let status: CellStatus = 'NoRecord';
      if (item) {
        status = item.status;
      } else if (inRange && (monIdx === 5 || monIdx === 6)) {
        // Sat/Sun within recorded semester range without a class entry
        status = 'NoClass';
      }

      currentWeek.push({
        date: ymd,
        dayLabel: item?.day || MON_FIRST_DAYS[monIdx],
        status,
        inSemester: cursor >= start && cursor <= end,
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
      stats: { presentDays, absentDays, currentStreak, longestStreak },
    };
  }, [daily]);

  // Open on the latest week when horizontally scrollable on phone
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weeks]);

  if (!daily || daily.length === 0 || weeks.length === 0) return null;

  return (
    <section
      aria-label="Attendance Calendar Heatmap"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Attendance Calendar
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tap or focus any day square to inspect its date and status.
          </p>
        </div>
      </div>

      {/* Scrollable inside calendar only on phone; full grid on tablet/desktop */}
      <div ref={scrollRef} className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          {/* Month Labels */}
          <div className="flex items-center pl-9 mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {weeks.map((_, colIdx) => {
              const header = monthHeaders.find((h) => h.colIndex === colIdx);
              return (
                <div key={colIdx} className="w-5 mr-1.5 shrink-0 text-left">
                  {header ? header.label : ''}
                </div>
              );
            })}
          </div>

          <div className="flex">
            {/* Weekday Labels (Mon to Sun) */}
            <div className="flex flex-col gap-1.5 pr-2 text-[10px] font-medium text-slate-500 dark:text-slate-400 w-9 shrink-0">
              {MON_FIRST_DAYS.map((day, idx) => (
                <span key={day} className="h-5 leading-5">
                  {idx % 2 === 0 ? day : ''}
                </span>
              ))}
            </div>

            {/* Week Columns */}
            <div className="flex gap-1.5">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((cell) => {
                    const statusText = formatStatusText(cell.status);
                    const isSelected = selected?.date === cell.date;
                    return (
                      <button
                        key={cell.date}
                        type="button"
                        disabled={!cell.inSemester}
                        onClick={() => setSelected(cell)}
                        onFocus={() => setSelected(cell)}
                        title={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                        aria-label={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                        className={`relative flex items-center justify-center h-5 w-5 rounded-[4px] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${getCellStyle(
                          cell.status,
                          cell.inSemester
                        )} ${isSelected ? 'ring-2 ring-indigo-700 dark:ring-indigo-300 scale-110' : ''}`}
                      >
                        {cell.status === 'Absent' && (
                          <span aria-hidden="true" className="text-[11px] font-bold leading-none">
                            ×
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Day Output + Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
        <div aria-live="polite" className="min-h-[24px] flex items-center text-slate-700 dark:text-slate-200">
          {selected ? (
            <span>
              <strong className="font-mono">{selected.date}</strong> ({selected.dayLabel}) —{' '}
              <strong
                className={
                  selected.status === 'Present'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : selected.status === 'Absent'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-600 dark:text-slate-300'
                }
              >
                {formatStatusText(selected.status)}
              </strong>
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Select a day square to see details
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] bg-emerald-500" /> Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center h-3.5 w-3.5 rounded-[3px] bg-rose-500 text-white text-[9px] font-bold">
              ×
            </span>
            Absent
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] bg-slate-200 dark:bg-slate-700" /> Holiday / No class
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] border border-slate-300 dark:border-slate-700" /> No record
          </span>
        </div>
      </div>

      {/* Summary & Streaks */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3">
          <p className="text-slate-500 dark:text-slate-400">Present Days</p>
          <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats.presentDays}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3">
          <p className="text-slate-500 dark:text-slate-400">Absent Days</p>
          <p className="text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
            {stats.absentDays}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3">
          <p className="text-slate-500 dark:text-slate-400">Current Streak</p>
          <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
            {stats.currentStreak} {stats.currentStreak === 1 ? 'day' : 'days'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3">
          <p className="text-slate-500 dark:text-slate-400">Longest Streak</p>
          <p className="text-lg font-bold tabular-nums text-indigo-700 dark:text-indigo-400 mt-0.5">
            {stats.longestStreak} {stats.longestStreak === 1 ? 'day' : 'days'}
          </p>
        </div>
      </div>
    </section>
  );
}
