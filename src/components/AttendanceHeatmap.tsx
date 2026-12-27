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
  if (cell.status === 'Present') {
    return 'bg-[#c8ff4d] text-[#0a0a0f] font-extrabold';
  }
  if (cell.status === 'Absent') {
    return 'bg-[#1e1e2b] ring-2 ring-inset ring-[#ff7a9c] text-[#ff7a9c] font-bold';
  }
  return 'bg-[#222230] text-[#9a9ab0] font-medium';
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

  const { weeks, monthHeaders, presentCount } = useMemo(() => {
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

    if (!minDate || !maxDate) {
      return {
        weeks: [] as CalendarCell[][],
        monthHeaders: [] as { label: string; colIndex: number }[],
        presentCount: totalPresent,
      };
    }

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

      currentWeek.push({
        date: ymd,
        dayNum: cursor.getUTCDate(),
        dayLabel: item?.day || WEEKDAYS[dayOfWeek],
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
      presentCount: totalPresent,
    };
  }, [daily]);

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
      className="rounded-[28px] bg-[#16161f] p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-white tracking-tight">
          {presentCount} {presentCount === 1 ? 'day' : 'days'} present
        </h3>
        <span className="text-xs font-medium text-[#9a9ab0]">Daily Calendar</span>
      </div>

      {/* Scrollable inside the card only */}
      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div className="inline-block min-w-full">
          {/* Month Labels */}
          <div className="flex items-center pl-8 mb-2 text-[11px] font-bold text-[#9a9ab0]">
            {weeks.map((_, colIdx) => {
              const header = monthHeaders.find((h) => h.colIndex === colIdx);
              return (
                <div key={colIdx} className="w-6 mr-1.5 shrink-0 text-left">
                  {header ? header.label : ''}
                </div>
              );
            })}
          </div>

          <div className="flex">
            {/* Mon / Wed / Fri Labels */}
            <div className="flex flex-col gap-1.5 pr-2 text-[10px] font-bold text-[#9a9ab0] w-8 shrink-0">
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Mon</span>
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Wed</span>
              <span className="h-6 leading-6" />
              <span className="h-6 leading-6">Fri</span>
              <span className="h-6 leading-6" />
            </div>

            {/* Week Columns */}
            <div className="flex gap-1.5">
              {weeks.map((week, wIdx) => (
                <div
                  key={wIdx}
                  className="flex flex-col gap-1.5 animate-reveal"
                  style={{ animationDelay: `${Math.min(wIdx * 25, 350)}ms` }}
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
                        className={`flex items-center justify-center h-6 w-6 rounded-[7px] text-[10px] tabular-nums transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${getSquareClasses(
                          cell
                        )} ${isSelected ? 'scale-110 ring-2 ring-white' : ''}`}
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

      {/* Status Readout + Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
        <div aria-live="polite" className="min-h-[20px] text-[#9a9ab0]">
          {selected ? (
            <span>
              <strong className="font-mono text-white">{selected.date}</strong> ({selected.dayLabel})
              —{' '}
              <strong
                className={
                  selected.status === 'Present'
                    ? 'text-[#c8ff4d]'
                    : selected.status === 'Absent'
                      ? 'text-[#ff7a9c]'
                      : 'text-[#9a9ab0]'
                }
              >
                {formatStatusText(selected.status)}
              </strong>
            </span>
          ) : (
            <span>Tap, hover, or focus a date to inspect</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#9a9ab0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[4px] bg-[#c8ff4d]" /> Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[4px] bg-[#1e1e2b] ring-2 ring-inset ring-[#ff7a9c]" />
            Absent
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[4px] bg-[#222230]" /> Holiday / No data
          </span>
        </div>
      </div>
    </section>
  );
}
