'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

type CellStatus = 'Present' | 'Absent' | 'Holiday' | 'NoData';

interface CalendarCell {
  date: string;
  dayNum: number;
  dayLabel: string;
  status: CellStatus;
  inMonth: boolean;
  level: 0 | 1 | 2 | 3 | 4;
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

function getSquareClasses(cell: CalendarCell): string {
  if (!cell.inMonth) {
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

  const { monthBlocks, presentCount } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    const monthKeys = new Set<string>();
    let totalPresent = 0;

    for (const item of daily) {
      byDate.set(item.date, item);
      if (item.status === 'Present') totalPresent += 1;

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
        const status: CellStatus = item ? item.status : 'NoData';
        const level: 0 | 1 | 2 | 3 | 4 = status === 'Present' ? 4 : 0;

        currentWeek.push({
          date: ymd,
          dayNum: cursor.getUTCDate(),
          dayLabel: item?.day || WEEKDAYS[cursor.getUTCDay()],
          status,
          inMonth,
          level,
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
      presentCount: totalPresent,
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
    <section aria-label="Attendance Calendar Heatmap" className="h-full flex flex-col space-y-2.5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
        {presentCount} {presentCount === 1 ? 'day' : 'days'} present this semester
      </h3>

      <div className="flex-1 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] p-4 sm:p-5 shadow-sm space-y-3">
        {/* Scrollable inside the card only */}
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="inline-flex items-start min-w-full">
            {/* Mon / Wed / Fri Labels */}
            <div className="flex flex-col gap-1 pr-2 pt-6 text-[10px] font-medium text-slate-500 dark:text-[#8b949e] w-8 shrink-0">
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Mon</span>
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Wed</span>
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Fri</span>
              <span className="h-6 leading-6" />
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
                          const statusText = formatStatusText(cell.status);
                          const isSelected = selected?.date === cell.date;
                          return (
                            <button
                              key={cell.date}
                              type="button"
                              disabled={!cell.inMonth}
                              onClick={() => setSelected(cell)}
                              onMouseEnter={() => setSelected(cell)}
                              onFocus={() => setSelected(cell)}
                              title={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                              aria-label={`${cell.date} (${cell.dayLabel}): ${statusText}`}
                              className={`flex items-center justify-center h-6 w-6 rounded-[4px] text-[10px] tabular-nums transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${getSquareClasses(
                                cell
                              )} ${isSelected ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                            >
                              {cell.inMonth ? cell.dayNum : ''}
                            </button>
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
