'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, Calculator, Info, RotateCcw } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import { calculateWhatIfProjection } from '@/lib/attendance/calculator';
import { ATTENDANCE_THRESHOLDS } from '@/lib/attendance/config';

export default function EstimatorPage() {
  const [totalDays, setTotalDays] = useState('60');
  const [presentDays, setPresentDays] = useState('45');
  const [upcomingDays, setUpcomingDays] = useState('10');
  const [plannedAttendDays, setPlannedAttendDays] = useState('8');

  const projection = useMemo(() => {
    return calculateWhatIfProjection({
      totalDays: totalDays === '' ? -1 : Number(totalDays),
      presentDays: presentDays === '' ? -1 : Number(presentDays),
      upcomingDays: upcomingDays === '' ? 0 : Number(upcomingDays),
      plannedAttendDays: plannedAttendDays === '' ? 0 : Number(plannedAttendDays),
    });
  }, [totalDays, presentDays, upcomingDays, plannedAttendDays]);

  function handleReset() {
    setTotalDays('60');
    setPresentDays('45');
    setUpcomingDays('10');
    setPlannedAttendDays('8');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120]">
      <Header />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* Manual Estimate Banner */}
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/50 p-3.5 flex items-start gap-2.5 text-xs text-indigo-900 dark:text-indigo-200">
          <Info className="h-4 w-4 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
          <span>
            <strong>Manual What-If Estimate:</strong> Numbers below are calculated locally from
            your inputs and are <strong>not official SBTET attendance data</strong>.
          </span>
        </div>

        {/* Inputs Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  What-If Attendance Estimator
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Plan upcoming classes and check your projected 75% safety status.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="est-total"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Total Days So Far (T)
              </label>
              <input
                id="est-total"
                type="number"
                min={0}
                inputMode="numeric"
                value={totalDays}
                onChange={(e) => setTotalDays(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-base tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="est-present"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Days Present So Far (P)
              </label>
              <input
                id="est-present"
                type="number"
                min={0}
                inputMode="numeric"
                value={presentDays}
                onChange={(e) => setPresentDays(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-base tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="est-upcoming"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Upcoming Working Days
              </label>
              <input
                id="est-upcoming"
                type="number"
                min={0}
                inputMode="numeric"
                value={upcomingDays}
                onChange={(e) => setUpcomingDays(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-base tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="est-planned"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Days I Plan to Attend
              </label>
              <input
                id="est-planned"
                type="number"
                min={0}
                inputMode="numeric"
                value={plannedAttendDays}
                onChange={(e) => setPlannedAttendDays(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-base tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600"
              />
            </div>
          </div>

          {!projection.valid && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {projection.error}
            </div>
          )}
        </section>

        {/* Instant Projected Result */}
        {projection.valid && (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Projected Result (Manual Estimate)
              </h2>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${projection.projectedStatus.badgeClass}`}
              >
                {projection.projectedStatus.label}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <AttendanceRing percentage={projection.projectedPercentage} size={136} />

              <div className="flex-1 w-full grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400">Projected Attendance</p>
                  <p
                    className={`text-xl font-bold tabular-nums mt-1 ${projection.projectedStatus.textClass}`}
                  >
                    {projection.projectedPercentage}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400">Projected Days</p>
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
                    {projection.projectedPresentDays} / {projection.projectedTotalDays}
                  </p>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-1">
                  {projection.projectedPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct ? (
                    <>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Classes you can miss after this plan: {projection.daysCanMissAt75}{' '}
                        {projection.daysCanMissAt75 === 1 ? 'day' : 'days'}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        You remain at or above {ATTENDANCE_THRESHOLDS.safeMinPct}% (Safe).
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                        Days needed to reach {ATTENDANCE_THRESHOLDS.safeMinPct}%:{' '}
                        {projection.daysNeededFor75}{' '}
                        {projection.daysNeededFor75 === 1 ? 'day' : 'days'}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        Attend {projection.daysNeededFor75} consecutive working days after this plan
                        to reach {ATTENDANCE_THRESHOLDS.safeMinPct}%.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
