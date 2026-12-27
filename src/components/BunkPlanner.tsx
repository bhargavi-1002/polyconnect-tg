'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Info, XCircle } from 'lucide-react';
import { calculateBunkPlan } from '@/lib/attendance/bunk-planner';
import type { AttendanceRecord } from '@/lib/attendance/sbtet';

export function BunkPlanner({ record }: { record: AttendanceRecord }) {
  // Only pre-fill S if the data source actually provided semesterWorkingDays; never guess it
  const [semesterDaysInput, setSemesterDaysInput] = useState<string>(() =>
    typeof record.semesterWorkingDays === 'number' && record.semesterWorkingDays > 0
      ? String(record.semesterWorkingDays)
      : ''
  );
  const [bunkSlider, setBunkSlider] = useState<number>(0);

  const parsedS = useMemo(() => {
    const trimmed = semesterDaysInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? Math.trunc(n) : NaN;
  }, [semesterDaysInput]);

  const maxSlider = useMemo(() => {
    if (parsedS !== null && Number.isFinite(parsedS) && parsedS >= record.totalWorkingDays) {
      return Math.max(0, parsedS - record.totalWorkingDays);
    }
    return 30;
  }, [parsedS, record.totalWorkingDays]);

  const clampedSlider = Math.min(bunkSlider, maxSlider);

  const plan = useMemo(() => {
    return calculateBunkPlan({
      presentDays: record.attendedDays,
      conductedDays: record.totalWorkingDays,
      semesterTotalDays: parsedS,
      simulatedBunkDays: clampedSlider,
      monthly: record.monthly,
    });
  }, [record.attendedDays, record.totalWorkingDays, record.monthly, parsedS, clampedSlider]);

  return (
    <section
      aria-label="Exam-Eligibility Bunk Planner"
      className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
            Bunk Planner
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Based on your {record.attendedDays} present out of {record.totalWorkingDays} conducted
            days.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="bunk-semester-total"
            className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1"
          >
            <Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Semester total (S):
          </label>
          <input
            id="bunk-semester-total"
            type="number"
            min={record.totalWorkingDays}
            max={300}
            inputMode="numeric"
            value={semesterDaysInput}
            onChange={(e) => {
              setSemesterDaysInput(e.target.value);
              setBunkSlider(0);
            }}
            placeholder="e.g., 90"
            className="w-24 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-right text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
      </div>

      {/* Validation Error (e.g., S < T) */}
      {!plan.valid && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          {plan.error}
        </div>
      )}

      {/* Discrepancy Warning (Summary vs Monthly totals disagree) */}
      {plan.valid && plan.hasDiscrepancy && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span>{plan.discrepancyMessage}</span>
        </div>
      )}

      {/* Main Bunk Answer (hidden if invalid or discrepancy detected) */}
      {plan.valid && !plan.hasDiscrepancy && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-4 sm:p-5 space-y-2">
          {plan.hasSemesterTotal ? (
            plan.reachable75 ? (
              <>
                <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  {plan.bunkDays > 0 ? (
                    <>
                      You can bunk{' '}
                      <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {plan.bunkDays}
                      </span>{' '}
                      more {plan.bunkDays === 1 ? 'day' : 'days'} and still be eligible
                    </>
                  ) : (
                    <>You cannot bunk any more days and stay eligible</>
                  )}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {plan.remainingDays} remaining {plan.remainingDays === 1 ? 'day' : 'days'} in
                  semester • Need {plan.neededFor75} total present ({plan.mustAttend} more{' '}
                  {plan.mustAttend === 1 ? 'day' : 'days'} to attend).
                </p>
              </>
            ) : (
              <>
                <p className="text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                  75% can no longer be reached
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  Best possible attendance if you attend all {plan.remainingDays} remaining{' '}
                  {plan.remainingDays === 1 ? 'day' : 'days'}:{' '}
                  <strong className="tabular-nums">{plan.bestPossiblePercentage}%</strong>.
                </p>
              </>
            )
          ) : (
            <>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Safe to skip right now:{' '}
                <span className="text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {plan.safeToSkipNow}
                </span>{' '}
                {plan.safeToSkipNow === 1 ? 'day' : 'days'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Based on conducted days only (not a semester total). Enter your college
                calendar&apos;s semester total (S) above for the full semester plan.
              </p>
            </>
          )}
        </div>
      )}

      {/* Interactive Slider: "If I bunk X days" */}
      {plan.valid && !plan.hasDiscrepancy && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="bunk-slider"
              className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              If I bunk <span className="tabular-nums text-indigo-600 dark:text-indigo-400">{clampedSlider}</span>{' '}
              {clampedSlider === 1 ? 'day' : 'days'}
            </label>

            <div className="flex items-center gap-2">
              <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {plan.simulatedPercentage}%
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${plan.simulatedStatus.badgeClass}`}
              >
                {plan.simulatedStatus.key === 'safe' ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : plan.simulatedStatus.key === 'condonation' ? (
                  <AlertTriangle className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {plan.simulatedStatus.label}
              </span>
            </div>
          </div>

          <input
            id="bunk-slider"
            type="range"
            min={0}
            max={maxSlider}
            value={clampedSlider}
            onChange={(e) => setBunkSlider(Number(e.target.value))}
            className="w-full h-3 accent-indigo-600 cursor-pointer"
          />

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>0 days</span>
            <span>{maxSlider} days</span>
          </div>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
        <Info className="h-3.5 w-3.5 shrink-0" />
        <span>
          Estimate only. Confirm with your college. Condonation (65%–74.99%) is on medical grounds
          with a fee and is never counted as bunk allowance.
        </span>
      </p>
    </section>
  );
}
