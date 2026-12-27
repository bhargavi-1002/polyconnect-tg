'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  Search,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  RefreshCw,
  Calculator,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import { MonthlyChart } from '@/components/MonthlyChart';
import type { AttendanceLookupResponse } from '@/app/api/attendance/lookup/route';
import {
  calculateAttendanceEstimate,
  type AttendanceEstimate,
} from '@/lib/attendance/calculator';

export default function AttendancePage() {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<AttendanceLookupResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  // Separate Manual Calculator Fallback
  const [showCalculator, setShowCalculator] = useState(false);
  const [workingDays, setWorkingDays] = useState('');
  const [attendedDays, setAttendedDays] = useState('');
  const [targetPct, setTargetPct] = useState('75');
  const [estimate, setEstimate] = useState<AttendanceEstimate | null>(null);

  async function runLookup(targetPin: string) {
    if (loading) return;
    setLoading(true);
    setNetworkError(null);

    try {
      const res = await fetch('/api/attendance/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: targetPin }),
      });
      const data: AttendanceLookupResponse = await res.json();
      setLookupResult(data);
    } catch {
      setLookupResult(null);
      setNetworkError(
        'Network error while contacting the attendance service. Please check your internet connection and retry.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runLookup(pin);
  }

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const res = calculateAttendanceEstimate({
      workingDays: Number(workingDays),
      attendedDays: Number(attendedDays),
      targetPct: Number(targetPct) || 75,
    });
    setEstimate(res);
  }

  function handleResetCalculator() {
    setWorkingDays('');
    setAttendedDays('');
    setTargetPct('75');
    setEstimate(null);
  }

  const record = lookupResult?.state === 'found' ? lookupResult.record : undefined;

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

        {/* PIN Input Card */}
        <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
              Check Your Attendance
            </h1>
            <p className="text-sm text-[#697386]">
              Enter your Polytechnic PIN to view your attendance details.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="poly-pin"
                className="block text-xs font-semibold text-[#172033] mb-1.5"
              >
                Polytechnic PIN
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="poly-pin"
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g., 24001-CS-001"
                  autoComplete="off"
                  className="flex-1 rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-4 py-3 text-base font-mono uppercase text-[#172033] placeholder:text-[#697386]/60 focus:outline-none focus:ring-2 focus:ring-[#2457D6]/30 focus:border-[#2457D6] transition-all"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] disabled:opacity-60 text-white text-sm font-semibold px-6 py-3 transition-all active:scale-[0.99] shrink-0"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Track Attendance
                </button>
              </div>
            </div>

            <p className="flex items-start gap-2 text-xs text-[#697386]">
              <ShieldCheck className="h-4 w-4 text-[#16A37B] shrink-0 mt-0.5" />
              <span>
                Your PIN is used only as a lookup identifier. Personal details and official SBTET
                passwords are never required.
              </span>
            </p>
          </form>

          {/* Loading State */}
          {loading && (
            <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-5 flex items-center gap-3 text-xs text-[#697386]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2457D6] shrink-0" />
              <span>Retrieving attendance record...</span>
            </div>
          )}

          {/* Network Error State */}
          {networkError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Connection Error</p>
                  <p className="mt-0.5">{networkError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => runLookup(pin)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 text-white px-3.5 py-2 font-semibold shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          )}

          {/* Invalid PIN / Invalid Response / Server Error */}
          {lookupResult &&
            (lookupResult.state === 'invalid_pin' ||
              lookupResult.state === 'invalid_response' ||
              lookupResult.state === 'server_error') && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-start gap-2.5">
                <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {lookupResult.state === 'invalid_pin'
                      ? 'Invalid Polytechnic PIN'
                      : 'Unable to Retrieve Attendance'}
                  </p>
                  <p className="mt-0.5">{lookupResult.message}</p>
                </div>
              </div>
            )}

          {/* No Record Found / Source Unavailable */}
          {lookupResult &&
            (lookupResult.state === 'not_found' ||
              lookupResult.state === 'source_unavailable') && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#172033] flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-semibold">
                    {lookupResult.state === 'not_found'
                      ? 'No Attendance Record Found'
                      : 'Authorized Attendance Data Source Unavailable'}
                  </p>
                  <p className="text-[#697386] leading-relaxed">{lookupResult.message}</p>
                  {lookupResult.state === 'source_unavailable' && (
                    <button
                      type="button"
                      onClick={() => setShowCalculator(true)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#2457D6] hover:underline"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      Use Manual Attendance Calculator
                    </button>
                  )}
                </div>
              </div>
            )}
        </section>

        {/* Attendance Results Dashboard (Shown ONLY when authorized data is retrieved) */}
        {record && (
          <div className="space-y-6">
            {/* A & B: Overall + Summary Cards + Refresh */}
            <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] pb-4">
                <div className="space-y-1">
                  {record.studentName && (
                    <h2 className="text-base font-bold text-[#172033]">
                      {record.studentName}
                    </h2>
                  )}
                  <p className="text-xs text-[#697386]">
                    PIN: <strong className="font-mono text-[#172033]">{record.pin}</strong>
                    {record.branchCode ? ` • Branch: ${record.branchCode}` : ''}
                    {record.semester ? ` • ${record.semester}` : ''}
                    {record.scheme ? ` (${record.scheme})` : ''}
                    {record.collegeCode ? ` • College: ${record.collegeCode}` : ''}
                    {record.lastUpdated ? ` • Updated: ${record.lastUpdated}` : ''}
                  </p>
                  <div
                    className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
                      record.overallPercentage >= 75
                        ? 'bg-[#16A37B]/10 text-[#16A37B]'
                        : record.overallPercentage >= 65
                          ? 'bg-amber-500/10 text-amber-700'
                          : 'bg-rose-500/10 text-rose-700'
                    }`}
                  >
                    {record.overallPercentage >= 75 ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : record.overallPercentage >= 65 ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {record.status}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => runLookup(record.pin)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7EAF0] hover:border-[#2457D6] px-3.5 py-2 text-xs font-semibold text-[#172033] transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <AttendanceRing percentage={record.overallPercentage} />

                <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3.5">
                    <p className="text-[#697386]">Total Working Days</p>
                    <p className="text-lg font-bold text-[#172033] mt-0.5">
                      {record.totalWorkingDays}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3.5">
                    <p className="text-[#697386]">Days Present</p>
                    <p className="text-lg font-bold text-[#16A37B] mt-0.5">
                      {record.attendedDays}
                    </p>
                  </div>
                  {typeof record.absentDays === 'number' && (
                    <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3.5">
                      <p className="text-[#697386]">Days Absent</p>
                      <p className="text-lg font-bold text-[#172033] mt-0.5">
                        {record.absentDays}
                      </p>
                    </div>
                  )}
                  <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3.5">
                    <p className="text-[#697386]">Overall %</p>
                    <p className="text-lg font-bold text-[#2457D6] mt-0.5">
                      {record.overallPercentage}%
                    </p>
                  </div>
                </div>
              </div>

              {/* E: Verified Eligibility Info */}
              <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-4 text-xs text-[#697386] space-y-1.5">
                {typeof record.semesterWorkingDays === 'number' &&
                  typeof record.semesterPercentage === 'number' && (
                    <p>
                      <strong className="text-[#172033]">Full Semester Progress:</strong>{' '}
                      {record.attendedDays} / {record.semesterWorkingDays} total semester working
                      days ({record.semesterPercentage}% of full semester target).
                    </p>
                  )}
                <p>
                  <strong className="text-[#172033]">SBTET Eligibility Reference:</strong> 75% and
                  above meets the normal semester examination requirement; 65%–74.99% may require
                  medical condonation and institutional approval; below 65% falls under standard
                  detention criteria.
                </p>
              </div>
            </section>

            {/* C: Monthly Attendance (Only if source provides monthly data) */}
            {record.monthly && record.monthly.length > 0 && (
              <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 space-y-5">
                <h2 className="text-base font-semibold text-[#172033]">Monthly Attendance</h2>
                <MonthlyChart data={record.monthly} />
                <div className="overflow-x-auto rounded-xl border border-[#E7EAF0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                      <tr>
                        <th className="py-2.5 px-3">Month</th>
                        <th className="py-2.5 px-3">Working Days</th>
                        <th className="py-2.5 px-3">Days Present</th>
                        <th className="py-2.5 px-3">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {record.monthly.map((m) => (
                        <tr key={m.month}>
                          <td className="py-2.5 px-3 font-medium">{m.month}</td>
                          <td className="py-2.5 px-3">{m.workingDays}</td>
                          <td className="py-2.5 px-3">{m.attendedDays}</td>
                          <td className="py-2.5 px-3 font-semibold">{m.percentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* D: Daily Attendance (Only if source provides daily data) */}
            {record.daily && record.daily.length > 0 && (
              <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#172033]">Daily Attendance</h2>
                <div className="overflow-x-auto rounded-xl border border-[#E7EAF0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Day</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {record.daily.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 px-3 font-mono">{d.date}</td>
                          <td className="py-2.5 px-3">{d.day}</td>
                          <td className="py-2.5 px-3 font-semibold">
                            <span
                              className={
                                d.status === 'Present'
                                  ? 'text-[#16A37B]'
                                  : d.status === 'Absent'
                                    ? 'text-rose-600'
                                    : 'text-[#697386]'
                              }
                            >
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        {/* Separate Manual Attendance Calculator Fallback */}
        <section className="rounded-2xl border border-[#E7EAF0] bg-white overflow-hidden shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
          <button
            type="button"
            onClick={() => setShowCalculator((v) => !v)}
            aria-expanded={showCalculator}
            className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F7F8FC]/60 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Calculator className="h-4 w-4 text-[#2457D6]" />
              <div>
                <p className="text-sm font-semibold text-[#172033]">
                  Manual Attendance Calculator (Fallback Tool)
                </p>
                <p className="text-xs text-[#697386]">
                  Calculated estimate only — not official SBTET attendance data.
                </p>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#697386] transition-transform ${
                showCalculator ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showCalculator && (
            <div className="border-t border-[#E7EAF0] p-6 space-y-5">
              <form onSubmit={handleCalculate} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="calc-working" className="block text-xs font-medium text-[#172033] mb-1">
                      Total Working Days
                    </label>
                    <input
                      id="calc-working"
                      type="number"
                      min={1}
                      required
                      inputMode="numeric"
                      value={workingDays}
                      onChange={(e) => setWorkingDays(e.target.value)}
                      placeholder="e.g., 80"
                      className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-attended" className="block text-xs font-medium text-[#172033] mb-1">
                      Days Attended
                    </label>
                    <input
                      id="calc-attended"
                      type="number"
                      min={0}
                      required
                      inputMode="numeric"
                      value={attendedDays}
                      onChange={(e) => setAttendedDays(e.target.value)}
                      placeholder="e.g., 58"
                      className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-target" className="block text-xs font-medium text-[#172033] mb-1">
                      Target (%)
                    </label>
                    <input
                      id="calc-target"
                      type="number"
                      min={1}
                      max={99}
                      required
                      inputMode="numeric"
                      value={targetPct}
                      onChange={(e) => setTargetPct(e.target.value)}
                      className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] text-white text-xs font-semibold px-5 py-2.5"
                  >
                    Calculate Estimate
                  </button>
                  <button
                    type="button"
                    onClick={handleResetCalculator}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7EAF0] px-4 py-2.5 text-xs font-semibold text-[#697386]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>
              </form>

              {estimate && !estimate.valid && (
                <p className="text-xs text-rose-600">{estimate.error}</p>
              )}

              {estimate && estimate.valid && (
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-2xl font-bold text-[#172033]">{estimate.percentage}%</span>
                    <span className="text-xs font-semibold text-[#2457D6]">
                      {estimate.statusLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#172033]">{estimate.explanation}</p>
                  <p className="text-[11px] font-medium text-[#697386] pt-1 border-t border-[#E7EAF0]">
                    Calculated estimate — not official SBTET attendance data.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
