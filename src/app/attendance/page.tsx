'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  ExternalLink,
  Info,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import {
  calculateAttendanceEstimate,
  type AttendanceEstimate,
} from '@/lib/attendance/calculator';

export default function AttendancePage() {
  const [workingDays, setWorkingDays] = useState('');
  const [attendedDays, setAttendedDays] = useState('');
  const [targetPct, setTargetPct] = useState('75');
  const [estimate, setEstimate] = useState<AttendanceEstimate | null>(null);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const res = calculateAttendanceEstimate({
      workingDays: Number(workingDays),
      attendedDays: Number(attendedDays),
      targetPct: Number(targetPct) || 75,
    });
    setEstimate(res);
  }

  function handleReset() {
    setWorkingDays('');
    setAttendedDays('');
    setTargetPct('75');
    setEstimate(null);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#697386] hover:text-[#2457D6] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* Honest Official Integration Notice */}
        <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs text-[#697386]">
            <Info className="h-4 w-4 text-[#2457D6] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#172033]">
                Official SBTET Attendance Integration Not Connected
              </p>
              <p className="mt-0.5">
                SBTET Telangana does not provide a public attendance API. Check your official
                biometric record on the SBTET portal, or use the calculator below to estimate your
                status.
              </p>
            </div>
          </div>
          <a
            href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentAttendance"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E7EAF0] hover:border-[#2457D6] px-4 py-2 text-xs font-semibold text-[#2457D6] shrink-0 transition-colors"
          >
            Official SBTET Attendance <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Attendance Calculator */}
        <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-6">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#2457D6]" />
            <h1 className="text-xl sm:text-2xl font-bold text-[#172033]">
              Attendance Calculator
            </h1>
          </div>

          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="att-working" className="block text-xs font-medium text-[#172033] mb-1">
                  Total Working Days
                </label>
                <input
                  id="att-working"
                  type="number"
                  min={1}
                  required
                  inputMode="numeric"
                  value={workingDays}
                  onChange={(e) => setWorkingDays(e.target.value)}
                  placeholder="e.g., 80"
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2457D6]/30"
                />
              </div>

              <div>
                <label htmlFor="att-attended" className="block text-xs font-medium text-[#172033] mb-1">
                  Days Attended
                </label>
                <input
                  id="att-attended"
                  type="number"
                  min={0}
                  required
                  inputMode="numeric"
                  value={attendedDays}
                  onChange={(e) => setAttendedDays(e.target.value)}
                  placeholder="e.g., 58"
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2457D6]/30"
                />
              </div>

              <div>
                <label htmlFor="att-target" className="block text-xs font-medium text-[#172033] mb-1">
                  Target Percentage (%)
                </label>
                <input
                  id="att-target"
                  type="number"
                  min={1}
                  max={99}
                  required
                  inputMode="numeric"
                  value={targetPct}
                  onChange={(e) => setTargetPct(e.target.value)}
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2457D6]/30"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] text-white text-sm font-semibold px-6 py-2.5 transition-colors"
              >
                Calculate Estimate
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7EAF0] hover:bg-[#F7F8FC] text-xs font-semibold px-4 py-2.5 text-[#697386]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </form>

          {estimate && !estimate.valid && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              {estimate.error}
            </div>
          )}

          {estimate && estimate.valid && (
            <div className="rounded-2xl border border-[#E7EAF0] bg-[#F7F8FC] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-3xl font-bold text-[#172033]">{estimate.percentage}%</p>
                  <p className="text-xs text-[#697386] mt-0.5">
                    {estimate.attendedDays} attended / {estimate.workingDays} working days (
                    {estimate.missedDays} missed)
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    estimate.bracket === 'normal'
                      ? 'bg-[#16A37B]/10 text-[#16A37B]'
                      : estimate.bracket === 'condonation'
                        ? 'bg-amber-500/10 text-amber-700'
                        : 'bg-rose-500/10 text-rose-700'
                  }`}
                >
                  {estimate.bracket === 'normal' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {estimate.statusLabel}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#172033] leading-relaxed">
                {estimate.explanation}
              </p>

              <p className="text-[11px] font-medium text-[#697386] pt-2 border-t border-[#E7EAF0]">
                Calculated estimate — not official SBTET attendance data.
              </p>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
