'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, Calculator, Info, RotateCcw } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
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
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#f5f5f7]">
      <Header />

      <main
        id="main-content"
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-6"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a9ab0] hover:text-[#c8ff4d] transition-colors py-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <div className="rounded-[24px] bg-[#16161f] p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#9a9ab0]">
          <Info className="h-4 w-4 text-[#c8ff4d] shrink-0 mt-0.5" />
          <span>
            <strong className="text-white">Manual Estimate:</strong> Calculations update live from
            your inputs and are <strong className="text-white">not official SBTET data</strong>.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sliders & Number Inputs */}
          <section className="lg:col-span-7 rounded-[32px] bg-[#16161f] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#7c5cff] text-white">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-white">Attendance Estimator</h1>
                  <p className="text-xs font-medium text-[#9a9ab0]">
                    Use sliders or type numbers directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[16px] bg-[#222230] hover:bg-[#2c2c3d] px-4 py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="est-total" className="text-xs sm:text-sm font-bold text-white">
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
                    className="w-24 min-h-[48px] rounded-[16px] bg-[#0a0a0f] px-3 py-2 text-right text-base font-extrabold tabular-nums text-white focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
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
                  className="w-full h-3 accent-[#c8ff4d] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="est-present" className="text-xs sm:text-sm font-bold text-white">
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
                    className="w-24 min-h-[48px] rounded-[16px] bg-[#0a0a0f] px-3 py-2 text-right text-base font-extrabold tabular-nums text-white focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Days present slider"
                  min={0}
                  max={maxPresentSlider}
                  value={Math.max(0, Math.min(maxPresentSlider, presentDays))}
                  onChange={(e) => setPresentDays(Number(e.target.value))}
                  className="w-full h-3 accent-[#c8ff4d] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="est-upcoming" className="text-xs sm:text-sm font-bold text-white">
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
                    className="w-24 min-h-[48px] rounded-[16px] bg-[#0a0a0f] px-3 py-2 text-right text-base font-extrabold tabular-nums text-white focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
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
                  className="w-full h-3 accent-[#c8ff4d] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="est-planned" className="text-xs sm:text-sm font-bold text-white">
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
                    className="w-24 min-h-[48px] rounded-[16px] bg-[#0a0a0f] px-3 py-2 text-right text-base font-extrabold tabular-nums text-white focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Planned days to attend slider"
                  min={0}
                  max={maxPlannedSlider}
                  value={Math.max(0, Math.min(maxPlannedSlider, plannedAttendDays))}
                  onChange={(e) => setPlannedAttendDays(Number(e.target.value))}
                  className="w-full h-3 accent-[#c8ff4d] cursor-pointer"
                />
              </div>
            </div>

            {!projection.valid && (
              <div
                role="alert"
                className="rounded-[18px] bg-[#261620] p-4 text-xs font-bold text-[#ff7a9c]"
              >
                {projection.error}
              </div>
            )}
          </section>

          {/* Lime Result Hero Card */}
          {projection.valid && (
            <section
              aria-live="polite"
              className="lg:col-span-5 rounded-[32px] bg-[#c8ff4d] text-[#0a0a0f] p-7 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider">Projected Result</h2>
                <span className="rounded-full bg-[#0a0a0f] text-[#c8ff4d] px-3 py-1 text-xs font-extrabold">
                  {projection.projectedStatus.label}
                </span>
              </div>

              <div>
                <p className="text-[80px] sm:text-[96px] font-extrabold leading-none tracking-tighter tabular-nums">
                  {projection.projectedPercentage}%
                </p>
                <p className="text-sm font-bold mt-3">
                  {projection.projectedTotalDays === 0
                    ? 'Enter total days above to calculate your projection.'
                    : projection.projectedPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct
                      ? `You are safe. You can miss ${projection.daysCanMissAt75} more ${projection.daysCanMissAt75 === 1 ? 'day' : 'days'}.`
                      : `You need ${projection.daysNeededFor75} more consecutive ${projection.daysNeededFor75 === 1 ? 'day' : 'days'} to reach 75%.`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-[#7c5cff] text-white p-4">
                  <p className="text-xs font-medium opacity-85">Projected Total</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {projection.projectedTotalDays}
                  </p>
                </div>
                <div className="rounded-[20px] bg-[#0a0a0f] text-white p-4">
                  <p className="text-xs font-medium opacity-75">Projected Present</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {projection.projectedPresentDays}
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
