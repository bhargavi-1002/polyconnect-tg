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
  inMonth: boolean;
}

interface MonthBlock {
  key: string;
  label: string;
  weeks: CalendarCell[][];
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

  const { monthBlocks, statusCounts } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    const monthKeys = new Set<string>();
    const counts: Record<CalendarDayStatus, number> = {
      Present: 0,
      Absent: 0,
      'Half Day Present': 0,
      Holiday: 0,
      Weekend: 0,
      Error: 0,
      'No record': 0,
    };

    for (const item of daily) {
      byDate.set(item.date, item);
      if (item.status in counts) {
        counts[item.status] += 1;
      }

      const parsed = parseUtcDate(item.date);
      if (parsed) {
        const key = `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
        monthKeys.add(key);
      }
    }

    const sortedKeys = Array.from(monthKeys).sort();
    const blocks: MonthBlock[] = [];

    for (const key of sortedKeys) {
      const [yearStr, monthStr] = key.split('-');
      const year = Number(yearStr);
      const monthIdx = Number(monthStr) - 1;

      const monthStart = new Date(Date.UTC(year, monthIdx, 1));
      const monthEnd = new Date(Date.UTC(year, monthIdx + 1, 0));

      const gridStart = new Date(monthStart);
      gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay());

      const gridEnd = new Date(monthEnd);
      gridEnd.setUTCDate(gridEnd.getUTCDate() + (6 - gridEnd.getUTCDay()));

      const weeks: CalendarCell[][] = [];
      let currentWeek: CalendarCell[] = [];
      const cursor = new Date(gridStart);

      while (cursor <= gridEnd) {
        const ymd = toYmd(cursor);
        const item = byDate.get(ymd);
        const inMonth = cursor >= monthStart && cursor <= monthEnd;
        const status: CalendarDayStatus = item ? item.status : 'No record';

        currentWeek.push({
          date: ymd,
          dayLabel: item?.day || WEEKDAYS[cursor.getUTCDay()],
          status,
          inMonth,
        });

        if (currentWeek.length === 7) {
          weeks.push(currentWeek);
          currentWeek = [];
        }

        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      if (currentWeek.length > 0) {
        weeks.push(currentWeek);
      }

      blocks.push({
        key,
        label: `${MONTHS[monthIdx]} ${year}`,
        weeks,
      });
    }

    return {
      monthBlocks: blocks,
      statusCounts: counts,
    };
  }, [daily]);

  // Open on the latest week on narrow viewports
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [monthBlocks]);

  if (!daily || daily.length === 0 || monthBlocks.length === 0) return null;

  return (
    <section aria-label="Attendance Calendar Heatmap" className="space-y-2.5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
        {statusCounts.Present} {statusCounts.Present === 1 ? 'day' : 'days'} present this semester
      </h3>

      <div className="rounded-xl border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] p-4 sm:p-5 shadow-sm space-y-4">
        {/* Scrollable inside the card only */}
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="inline-flex items-start min-w-full">
            {/* Mon / Wed / Fri Labels */}
            <div className="flex flex-col gap-1 pr-2 pt-6 text-[10px] font-medium text-slate-500 dark:text-[#8b949e] w-8 shrink-0">
              <span className="h-4 leading-4" />
              <span className="h-4 leading-4">Mon</span>
              <span className="h-4 leading-4" />
              <span className="h-4 leading-4">Wed</span>
              <span className="h-4 leading-4" />
              <span className="h-4 leading-4">Fri</span>
              <span className="h-4 leading-4" />
            </div>

            {/* Separate Month Blocks with a small gap */}
            <div className="flex items-start gap-5">
              {monthBlocks.map((block, bIdx) => (
                <div key={block.key} className="space-y-1.5 shrink-0">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-[#8b949e]">
                    {block.label}
                  </div>
                  <div className="flex gap-1">
                    {block.weeks.map((week, wIdx) => (
                      <div
                        key={wIdx}
                        className="flex flex-col gap-1 animate-reveal"
                        style={{ animationDelay: `${Math.min((bIdx * 4 + wIdx) * 25, 450)}ms` }}
                      >
                        {week.map((cell) => {
                          const meta = CALENDAR_STATUS_CONFIG[cell.status];
                          const isSelected = selected?.date === cell.date;
                          return (
                            <button
                              key={cell.date}
                              type="button"
                              disabled={!cell.inMonth}
                              onClick={() => setSelected(cell)}
                              onMouseEnter={() => setSelected(cell)}
                              onFocus={() => setSelected(cell)}
                              title={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                              aria-label={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                              className={`h-4 w-4 rounded-[3px] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                cell.inMonth
                                  ? meta.swatchStyle
                                  : 'bg-transparent pointer-events-none'
                              } ${isSelected ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : ''}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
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

        {/* Always-visible Legend with Full Meaning & Day Counts */}
        <div
          aria-label="Calendar Status Legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-slate-100 dark:border-[#21262d] text-[11px] text-slate-600 dark:text-[#8b949e]"
        >
          {CALENDAR_LEGEND_ORDER.map((statusKey) => {
            const meta = CALENDAR_STATUS_CONFIG[statusKey];
            const count = statusCounts[statusKey];
            return (
              <span key={statusKey} className="inline-flex items-center gap-1.5">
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
