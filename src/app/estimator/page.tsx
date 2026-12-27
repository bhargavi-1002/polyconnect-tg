'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Calculator, CheckCircle2, Info, RotateCcw, XCircle } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import { calculateWhatIfProjection } from '@/lib/attendance/calculator';
import { ATTENDANCE_THRESHOLDS } from '@/lib/attendance/config';

export default function EstimatorPage() {
  const [totalDays, setTotalDays] = useState(60);
  const [presentDays, setPresentDays] = useState(45);
  const [upcomingDays, setUpcomingDays] = useState(10);
  const [plannedAttendDays, setPlannedAttendDays] = useState(8);

  const projection = useMemo(() => {
    return calculateWhatIfProjection({
      totalDays,
      presentDays,
      upcomingDays,
      plannedAttendDays,
    });
  }, [totalDays, presentDays, upcomingDays, plannedAttendDays]);

  function handleReset() {
    setTotalDays(60);
    setPresentDays(45);
    setUpcomingDays(10);
    setPlannedAttendDays(8);
  }

  function parseSafeInt(raw: string): number {
    if (raw === '') return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  }

  const maxPresentSlider = Math.max(totalDays, 1);
  const maxPlannedSlider = Math.max(upcomingDays, 1);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main
        id="main-content"
        className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors py-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* Manual Estimate Notice */}
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/50 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
          <Info className="h-4 w-4 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
          <span>
            <strong>Manual Estimate:</strong> Calculations update instantly from your inputs and are{' '}
            <strong>not official SBTET attendance data</strong>.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Inputs with Sliders & Number Fields */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                    Attendance Estimator
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Use the sliders or type numbers directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div className="space-y-5">
              {/* Total Days (T) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="est-total"
                    className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Total working days so far
                  </label>
                  <input
                    id="est-total"
                    type="number"
                    min={0}
                    max={300}
                    inputMode="numeric"
                    value={totalDays}
                    onChange={(e) => setTotalDays(parseSafeInt(e.target.value))}
                    className="w-24 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-right text-base font-semibold tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/40"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Total working days slider"
                  min={0}
                  max={200}
                  value={Math.max(0, Math.min(200, totalDays))}
                  onChange={(e) => {
                    const nextT = Number(e.target.value);
                    setTotalDays(nextT);
                    if (presentDays > nextT) setPresentDays(nextT);
                  }}
                  className="w-full h-3 accent-indigo-700 cursor-pointer"
                />
              </div>

              {/* Present Days (P) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="est-present"
                    className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Days present so far
                  </label>
                  <input
                    id="est-present"
                    type="number"
                    min={0}
                    max={300}
                    inputMode="numeric"
                    value={presentDays}
                    onChange={(e) => setPresentDays(parseSafeInt(e.target.value))}
                    className="w-24 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-right text-base font-semibold tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/40"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Days present slider"
                  min={0}
                  max={maxPresentSlider}
                  value={Math.max(0, Math.min(maxPresentSlider, presentDays))}
                  onChange={(e) => setPresentDays(Number(e.target.value))}
                  className="w-full h-3 accent-indigo-700 cursor-pointer"
                />
              </div>

              {/* Upcoming Days */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="est-upcoming"
                    className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Upcoming working days
                  </label>
                  <input
                    id="est-upcoming"
                    type="number"
                    min={0}
                    max={200}
                    inputMode="numeric"
                    value={upcomingDays}
                    onChange={(e) => setUpcomingDays(parseSafeInt(e.target.value))}
                    className="w-24 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-right text-base font-semibold tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/40"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Upcoming working days slider"
                  min={0}
                  max={90}
                  value={Math.max(0, Math.min(90, upcomingDays))}
                  onChange={(e) => {
                    const nextU = Number(e.target.value);
                    setUpcomingDays(nextU);
                    if (plannedAttendDays > nextU) setPlannedAttendDays(nextU);
                  }}
                  className="w-full h-3 accent-indigo-700 cursor-pointer"
                />
              </div>

              {/* Planned to Attend */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="est-planned"
                    className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Upcoming days I plan to attend
                  </label>
                  <input
                    id="est-planned"
                    type="number"
                    min={0}
                    max={200}
                    inputMode="numeric"
                    value={plannedAttendDays}
                    onChange={(e) => setPlannedAttendDays(parseSafeInt(e.target.value))}
                    className="w-24 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-right text-base font-semibold tabular-nums text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600/40"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Planned days to attend slider"
                  min={0}
                  max={maxPlannedSlider}
                  value={Math.max(0, Math.min(maxPlannedSlider, plannedAttendDays))}
                  onChange={(e) => setPlannedAttendDays(Number(e.target.value))}
                  className="w-full h-3 accent-indigo-700 cursor-pointer"
                />
              </div>
            </div>

            {!projection.valid && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {projection.error}
              </div>
            )}
          </section>

          {/* Instant Result Panel */}
          {projection.valid && (
            <section
              aria-live="polite"
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Projected Result
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${projection.projectedStatus.badgeClass}`}
                >
                  {projection.projectedStatus.key === 'safe' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : projection.projectedStatus.key === 'condonation' ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {projection.projectedStatus.label}
                </span>
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <AttendanceRing percentage={projection.projectedPercentage} size={148} />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {projection.projectedTotalDays === 0
                    ? 'Enter total days above to calculate your projection.'
                    : projection.projectedPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct
                      ? `You are safe. You can miss ${projection.daysCanMissAt75} more ${projection.daysCanMissAt75 === 1 ? 'day' : 'days'}.`
                      : `You need ${projection.daysNeededFor75} more consecutive ${projection.daysNeededFor75 === 1 ? 'day' : 'days'} to reach 75%.`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400">Projected Total</p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    {projection.projectedTotalDays} days
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400">Projected Present</p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    {projection.projectedPresentDays} days
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
