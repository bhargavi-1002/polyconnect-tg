'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CALENDAR_LEGEND_ORDER,
  CALENDAR_STATUS_CONFIG,
  type CalendarDayStatus,
} from '@/lib/attendance/calendar-config';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

interface CalendarCell {
  date: string;
  dayLabel: string;
  status: CalendarDayStatus;
  inRange: boolean;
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

export function AttendanceHeatmap({ daily }: { daily: DailyAttendanceItem[] }) {
  const [selected, setSelected] = useState<CalendarCell | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const { weeks, monthHeaders, statusCounts } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    const counts: Record<CalendarDayStatus, number> = {
      Present: 0,
      Absent: 0,
      'Half Day Present': 0,
      Holiday: 0,
      Weekend: 0,
      Error: 0,
      'No record': 0,
    };

    let minActiveDate: Date | null = null;
    let maxActiveDate: Date | null = null;

    for (const item of daily) {
      byDate.set(item.date, item);
      const parsed = parseUtcDate(item.date);
      if (parsed && item.status !== 'No record') {
        if (!minActiveDate || parsed < minActiveDate) minActiveDate = parsed;
        if (!maxActiveDate || parsed > maxActiveDate) maxActiveDate = parsed;
      }
    }

    if (!minActiveDate || !maxActiveDate) {
      return {
        weeks: [] as CalendarCell[][],
        monthHeaders: [] as { label: string; colIndex: number }[],
        statusCounts: counts,
      };
    }

    // End at the end of the latest active month (hides empty future months)
    const activeEnd = new Date(
      Date.UTC(maxActiveDate.getUTCFullYear(), maxActiveDate.getUTCMonth() + 1, 0)
    );

    const gridStart = new Date(minActiveDate);
    gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay());

    const gridEnd = new Date(activeEnd);
    gridEnd.setUTCDate(gridEnd.getUTCDate() + (6 - gridEnd.getUTCDay()));

    const builtWeeks: CalendarCell[][] = [];
    const headers: { label: string; colIndex: number }[] = [];
    let lastMonthKey = '';

    const cursor = new Date(gridStart);
    let currentWeek: CalendarCell[] = [];

    while (cursor <= gridEnd) {
      const ymd = toYmd(cursor);
      const item = byDate.get(ymd);
      const inRange = cursor >= minActiveDate && cursor <= activeEnd;
      const dayOfWeek = cursor.getUTCDay();
      const monthKey = `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`;

      if (dayOfWeek === 0 && monthKey !== lastMonthKey && cursor <= activeEnd) {
        headers.push({
          label: `${MONTHS[cursor.getUTCMonth()]} ${cursor.getUTCFullYear()}`,
          colIndex: builtWeeks.length,
        });
        lastMonthKey = monthKey;
      }

      const status: CalendarDayStatus = item ? item.status : 'No record';
      if (inRange && status in counts) {
        counts[status] += 1;
      }

      currentWeek.push({
        date: ymd,
        dayLabel: item?.day || WEEKDAYS[dayOfWeek],
        status,
        inRange,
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
      statusCounts: counts,
    };
  }, [daily]);

  // Open on the current/latest month when scrollable
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weeks]);

  if (!daily || daily.length === 0 || weeks.length === 0) return null;

  return (
    <section aria-label="Attendance Calendar Heatmap" className="space-y-2.5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
        {statusCounts.Present} {statusCounts.Present === 1 ? 'day' : 'days'} present this semester
      </h3>

      <div className="rounded-xl border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] p-4 sm:p-5 shadow-sm space-y-4">
        {/* Continuous GitHub-style Grid (no uneven month gaps, larger squares on desktop) */}
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="inline-block min-w-full">
            {/* Month Labels */}
            <div className="flex items-center pl-8 mb-1.5 text-[11px] font-medium text-slate-500 dark:text-[#8b949e]">
              {weeks.map((_, colIdx) => {
                const header = monthHeaders.find((h) => h.colIndex === colIdx);
                return (
                  <div
                    key={colIdx}
                    className="w-4 md:w-5 lg:w-6 mr-1 lg:mr-1.5 shrink-0 text-left whitespace-nowrap"
                  >
                    {header ? header.label : ''}
                  </div>
                );
              })}
            </div>

            <div className="flex">
              {/* Mon / Wed / Fri Labels */}
              <div className="flex flex-col gap-1 lg:gap-1.5 pr-2 text-[10px] font-medium text-slate-500 dark:text-[#8b949e] w-8 shrink-0">
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6" />
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6">Mon</span>
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6" />
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6">Wed</span>
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6" />
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6">Fri</span>
                <span className="h-4 md:h-5 lg:h-6 leading-4 md:leading-5 lg:leading-6" />
              </div>

              {/* Continuous Week Columns */}
              <div className="flex gap-1 lg:gap-1.5">
                {weeks.map((week, wIdx) => (
                  <div
                    key={wIdx}
                    className="flex flex-col gap-1 lg:gap-1.5 animate-reveal"
                    style={{ animationDelay: `${Math.min(wIdx * 20, 360)}ms` }}
                  >
                    {week.map((cell) => {
                      const meta = CALENDAR_STATUS_CONFIG[cell.status];
                      const isSelected = selected?.date === cell.date;
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          disabled={!cell.inRange}
                          onClick={() => setSelected(cell)}
                          onMouseEnter={() => setSelected(cell)}
                          onFocus={() => setSelected(cell)}
                          title={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                          aria-label={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                          className={`h-4 w-4 md:h-5 md:w-5 lg:h-6 lg:w-6 rounded-[3px] lg:rounded-[4px] focus:outline-none ${
                            cell.inRange
                              ? meta.swatchStyle
                              : 'bg-transparent pointer-events-none'
                          } ${isSelected ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Day Readout */}
        <div
          aria-live="polite"
          className="min-h-[20px] pt-2 border-t border-slate-100 dark:border-[#21262d] text-xs text-slate-600 dark:text-[#8b949e]"
        >
          {selected ? (
            <span>
              <strong className="font-mono text-slate-900 dark:text-[#e6edf3]">
                {selected.date}
              </strong>{' '}
              ({selected.dayLabel}) —{' '}
              <strong className={CALENDAR_STATUS_CONFIG[selected.status].textClass}>
                {CALENDAR_STATUS_CONFIG[selected.status].label}
              </strong>
            </span>
          ) : (
            <span>Tap, click, hover, or focus a square to see the date and status</span>
          )}
        </div>

        {/* Wrapping Legend with Full Meaning & Day Counts */}
        <div
          aria-label="Calendar Status Legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-slate-100 dark:border-[#21262d] text-[11px] text-slate-600 dark:text-[#8b949e]"
        >
          {CALENDAR_LEGEND_ORDER.map((statusKey) => {
            const meta = CALENDAR_STATUS_CONFIG[statusKey];
            const count = statusCounts[statusKey];
            return (
              <span key={statusKey} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className={`h-3.5 w-3.5 rounded-[3px] shrink-0 ${meta.swatchStyle}`} />
                <span>
                  {meta.label}{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-[#e6edf3]">
                    ({count})
                  </strong>
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
