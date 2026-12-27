'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CALENDAR_LEGEND_ORDER,
  CALENDAR_STATUS_CONFIG,
  type CalendarDayStatus,
} from '@/lib/attendance/calendar-config';
import type { DailyAttendanceItem } from '@/lib/attendance/sbtet';

interface MonthDayCell {
  date: string;
  dayNum: number;
  dayLabel: string;
  status: CalendarDayStatus;
  inMonth: boolean;
}

interface MonthView {
  key: string;
  label: string;
  cells: MonthDayCell[];
  counts: Record<CalendarDayStatus, number>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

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
  const [selected, setSelected] = useState<MonthDayCell | null>(null);
  const touchStartX = useRef<number | null>(null);

  const { months, totalPresent } = useMemo(() => {
    const byDate = new Map<string, DailyAttendanceItem>();
    const activeMonthKeys = new Set<string>();
    let presentSum = 0;

    for (const item of daily) {
      byDate.set(item.date, item);
      if (item.status === 'Present') presentSum += 1;

      // Only include months that have at least one non-'No record' entry (hides empty future months)
      const parsed = parseUtcDate(item.date);
      if (parsed && item.status !== 'No record') {
        const key = `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
        activeMonthKeys.add(key);
      }
    }

    const sortedKeys = Array.from(activeMonthKeys).sort();
    const views: MonthView[] = [];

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

      const cells: MonthDayCell[] = [];
      const counts: Record<CalendarDayStatus, number> = {
        Present: 0,
        Absent: 0,
        'Half Day Present': 0,
        Holiday: 0,
        Weekend: 0,
        Error: 0,
        'No record': 0,
      };

      const cursor = new Date(gridStart);
      while (cursor <= gridEnd) {
        const ymd = toYmd(cursor);
        const item = byDate.get(ymd);
        const inMonth = cursor >= monthStart && cursor <= monthEnd;
        const status: CalendarDayStatus = item ? item.status : 'No record';

        if (inMonth) {
          counts[status] += 1;
        }

        cells.push({
          date: ymd,
          dayNum: cursor.getUTCDate(),
          dayLabel: item?.day || WEEKDAYS[cursor.getUTCDay()],
          status,
          inMonth,
        });

        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      views.push({
        key,
        label: `${MONTHS[monthIdx]} ${year}`,
        cells,
        counts,
      });
    }

    return { months: views, totalPresent: presentSum };
  }, [daily]);

  // Open on the current/latest active month
  const [monthIndex, setMonthIndex] = useState<number>(() => Math.max(0, months.length - 1));
  const safeIndex = Math.min(monthIndex, Math.max(0, months.length - 1));
  const activeMonth = months[safeIndex];

  if (!daily || daily.length === 0 || !activeMonth) return null;

  function goPrev() {
    setSelected(null);
    setMonthIndex((idx) => Math.max(0, Math.min(idx, months.length - 1) - 1));
  }

  function goNext() {
    setSelected(null);
    setMonthIndex((idx) => Math.min(months.length - 1, idx + 1));
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 45) goPrev();
    else if (delta < -45) goNext();
  }

  const presentStatusesInMonth = CALENDAR_LEGEND_ORDER.filter(
    (statusKey) => activeMonth.counts[statusKey] > 0
  );

  return (
    <section aria-label="Attendance Calendar Heatmap" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          {totalPresent} {totalPresent === 1 ? 'day' : 'days'} present this semester
        </h3>
      </div>

      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm space-y-4"
      >
        {/* Month Header with Prev / Next Arrows */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={safeIndex === 0}
            aria-label="Previous month"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
            {activeMonth.label}
          </h4>

          <button
            type="button"
            onClick={goNext}
            disabled={safeIndex >= months.length - 1}
            aria-label="Next month"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* 7-Column Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* 7-Column Month Grid (No Horizontal Scrolling) */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {activeMonth.cells.map((cell) => {
            if (!cell.inMonth) {
              return <div key={cell.date} aria-hidden="true" className="aspect-square" />;
            }

            const meta = CALENDAR_STATUS_CONFIG[cell.status];
            const isSelected = selected?.date === cell.date;

            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => setSelected(cell)}
                onFocus={() => setSelected(cell)}
                title={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                aria-label={`${cell.date} (${cell.dayLabel}): ${meta.label}`}
                className={`aspect-square w-full min-h-[38px] sm:min-h-[44px] rounded-xl flex items-center justify-center text-xs sm:text-sm tabular-nums transition-transform focus:outline-none ${meta.cellStyle} ${
                  isSelected ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900' : ''
                }`}
              >
                {cell.dayNum}
              </button>
            );
          })}
        </div>

        {/* Selected Day Readout */}
        <div
          aria-live="polite"
          className="min-h-[22px] pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300"
        >
          {selected ? (
            <span>
              <strong className="font-mono text-slate-900 dark:text-slate-50">
                {selected.date}
              </strong>{' '}
              ({selected.dayLabel}) —{' '}
              <strong className={CALENDAR_STATUS_CONFIG[selected.status].textClass}>
                {CALENDAR_STATUS_CONFIG[selected.status].label}
              </strong>
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Tap or focus a day to see its status
            </span>
          )}
        </div>

        {/* Compact Wrapping Legend (Only statuses present this month, with counts) */}
        <div
          aria-label="Calendar Status Legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
        >
          {presentStatusesInMonth.map((statusKey) => {
            const meta = CALENDAR_STATUS_CONFIG[statusKey];
            const count = activeMonth.counts[statusKey];
            return (
              <span key={statusKey} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className={`h-3 w-3 rounded-[4px] shrink-0 ${meta.swatchStyle}`} />
                <span>
                  {meta.label}{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-slate-50">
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
