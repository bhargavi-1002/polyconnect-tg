'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

type SourceStatus = DailyAttendanceItem['status'];
type CellStatus = SourceStatus | 'NoData';

const LEGEND_ITEMS: Array<{ status: SourceStatus; swatchClass: string }> = [
  {
    status: 'Present',
    swatchClass: 'bg-[#39d353]',
  },
  {
    status: 'Absent',
    swatchClass: 'bg-[#fb7185]/25 border border-[#fb7185]',
  },
  {
    status: 'Half Day',
    swatchClass: 'bg-[#fbbf24]/30 border border-[#fbbf24]',
  },
  {
    status: 'Holiday',
    swatchClass: 'bg-sky-500/20 border border-sky-400/60',
  },
  {
    status: 'Weekend',
    swatchClass: 'bg-slate-200 dark:bg-slate-700/60',
  },
  {
    status: 'Error',
    swatchClass: 'bg-[#c084fc]/25 border border-[#c084fc]',
  },
];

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
  switch (cell.status) {
    case 'Present':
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
    case 'Absent':
      return 'bg-[#fb7185]/20 border border-[#fb7185] text-rose-800 dark:text-rose-200 font-semibold';
    case 'Half Day':
      return 'bg-[#fbbf24]/30 border border-[#fbbf24] text-amber-950 dark:text-amber-100 font-semibold';
    case 'Holiday':
      return 'bg-sky-500/20 border border-sky-400/60 text-sky-900 dark:text-sky-200';
    case 'Weekend':
      return 'bg-slate-200 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300';
    case 'Error':
      return 'bg-[#c084fc]/25 border border-[#c084fc] text-purple-900 dark:text-purple-200 font-semibold';
    case 'NoData':
    default:
      return 'bg-[#ebedf0] dark:bg-[#161b22] text-slate-600 dark:text-[#8b949e]';
  }
}

function formatStatusText(status: CellStatus): string {
  return status === 'NoData' ? 'No class / No data' : status;
}

export function AttendanceHeatmap({
  daily,
  highlightStatus = null,
}: {
  daily: DailyAttendanceItem[];
  highlightStatus?: 'Absent' | 'Error' | null;
}) {
  const [selected, setSelected] = useState<CalendarCell | null>(null);
  const [legendFilter, setLegendFilter] = useState<SourceStatus | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeHighlight = highlightStatus ?? legendFilter;

  const { monthBlocks, presentCount, presentStatuses } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    const monthKeys = new Set<string>();
    const statusSet = new Set<SourceStatus>();
    let totalPresent = 0;

    for (const item of daily) {
      byDate.set(item.date, item);
      statusSet.add(item.status);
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
      presentStatuses: statusSet,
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
    <section aria-label="Attendance Calendar Heatmap" className="min-w-0 space-y-2.5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
        {presentCount} {presentCount === 1 ? 'day' : 'days'} present this semester
      </h3>

      <div className="min-w-0 rounded-xl border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] p-4 sm:p-5 shadow-sm space-y-4">
        {/* Scrollable inside the card only; centred when narrower than card */}
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="flex w-full">
            <div className="inline-flex items-start mx-auto">
              {/* Mon / Wed / Fri Labels */}
              <div className="flex flex-col gap-1.5 pr-2.5 pt-6 text-[11px] font-medium text-slate-500 dark:text-[#8b949e] w-9 shrink-0">
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10" />
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10">Mon</span>
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10" />
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10">Wed</span>
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10" />
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10">Fri</span>
                <span className="h-7 sm:h-8 lg:h-10 leading-7 sm:leading-8 lg:leading-10" />
              </div>

              {/* Separate Month Blocks with a small gap */}
              <div className="flex items-start gap-6">
                {monthBlocks.map((block, bIdx) => (
                  <div key={block.key} className="space-y-1.5 shrink-0">
                    <div className="text-xs font-semibold text-slate-600 dark:text-[#8b949e]">
                      {block.label}
                    </div>
                    <div className="flex gap-1.5">
                      {block.weeks.map((week, wIdx) => (
                        <div
                          key={wIdx}
                          className="flex flex-col gap-1.5 animate-reveal"
                          style={{ animationDelay: `${Math.min((bIdx * 4 + wIdx) * 25, 450)}ms` }}
                        >
                          {week.map((cell) => {
                            const statusText = formatStatusText(cell.status);
                            const isSelected = selected?.date === cell.date;
                            const isHighlighted =
                              cell.inMonth &&
                              activeHighlight !== null &&
                              cell.status === activeHighlight;
                            const isDimmed =
                              cell.inMonth &&
                              activeHighlight !== null &&
                              cell.status !== activeHighlight;
                            const highlightRingClass = isHighlighted
                              ? activeHighlight === 'Error'
                                ? 'ring-2 ring-purple-600 dark:ring-purple-400'
                                : activeHighlight === 'Absent'
                                  ? 'ring-2 ring-rose-600 dark:ring-rose-400'
                                  : 'ring-2 ring-indigo-600 dark:ring-indigo-400'
                              : isSelected
                                ? 'ring-2 ring-slate-900 dark:ring-white'
                                : '';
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
                                className={`flex items-center justify-center h-7 w-7 sm:h-8 sm:w-8 lg:h-10 lg:w-10 rounded-[6px] text-[11px] lg:text-xs tabular-nums transition-[transform,opacity,box-shadow] duration-150 ${
                                  cell.inMonth ? 'hover:scale-110 hover:z-10 hover:shadow-sm' : ''
                                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${getSquareClasses(
                                  cell
                                )} ${highlightRingClass} ${isDimmed ? 'opacity-30' : ''}`}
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
                        : selected.status === 'Error'
                          ? 'text-purple-600 dark:text-[#c084fc]'
                          : selected.status === 'Half Day'
                            ? 'text-amber-600 dark:text-[#fbbf24]'
                            : selected.status === 'Holiday'
                              ? 'text-sky-600 dark:text-sky-400'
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

          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-[#8b949e]">
            {LEGEND_ITEMS.filter((item) => presentStatuses.has(item.status)).map((item) => {
              const isFilterActive = legendFilter === item.status;
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() =>
                    setLegendFilter((prev) => (prev === item.status ? null : item.status))
                  }
                  aria-pressed={isFilterActive}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors duration-150 ${
                    isFilterActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold ring-1 ring-indigo-300 dark:ring-indigo-700'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className={`h-3 w-3 rounded-[2px] ${item.swatchClass}`} />
                  <span>{item.status}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
