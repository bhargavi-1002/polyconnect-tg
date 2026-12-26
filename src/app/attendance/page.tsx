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
  Calculator,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import type { AttendanceLookupResponse } from '@/app/api/attendance/lookup/route';
import {
  calculateAttendanceEstimate,
  type AttendanceEstimate,
} from '@/lib/attendance/calculator';

export default function AttendancePage() {
  // Primary PIN Lookup State
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<AttendanceLookupResponse | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Optional Separate Attendance Calculator State
  const [showCalculator, setShowCalculator] = useState(false);
  const [workingDays, setWorkingDays] = useState('');
  const [attendedDays, setAttendedDays] = useState('');
  const [targetPct, setTargetPct] = useState('75');
  const [estimate, setEstimate] = useState<AttendanceEstimate | null>(null);

  async function handleCheckAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setLookupResult(null);
    setConnectionError(null);

    try {
      const res = await fetch('/api/attendance/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data: AttendanceLookupResponse = await res.json();
      setLookupResult(data);
    } catch {
      setConnectionError(
        'Connection failed while reaching the attendance service. Please check your internet connection and try again.'
      );
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#697386] hover:text-[#2457D6] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* Primary Screen: Check Your Attendance */}
        <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
              Check Your Attendance
            </h1>
            <p className="text-sm text-[#697386]">
              Enter your Polytechnic PIN to check your attendance.
            </p>
          </div>

          <form onSubmit={handleCheckAttendance} className="space-y-4">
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
                  Check Attendance
                </button>
              </div>
            </div>

            <p className="flex items-start gap-2 text-xs text-[#697386]">
              <ShieldCheck className="h-4 w-4 text-[#16A37B] shrink-0 mt-0.5" />
              <span>
                Your PIN is used only as a lookup identifier. Unnecessary personal details and
                official SBTET passwords are never required.
              </span>
            </p>
          </form>

          {/* Loading State */}
          {loading && (
            <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-5 flex items-center gap-3 text-xs text-[#697386]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2457D6] shrink-0" />
              <span>Checking authorized attendance source...</span>
            </div>
          )}

          {/* Connection Failure */}
          {connectionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Connection Error</p>
                <p className="mt-0.5">{connectionError}</p>
              </div>
            </div>
          )}

          {/* Error / Unavailable States */}
          {lookupResult &&
            (lookupResult.state === 'invalid_pin' ||
              lookupResult.state === 'server_error' ||
              lookupResult.state === 'invalid_response') && (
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

          {lookupResult &&
            (lookupResult.state === 'not_found' ||
              lookupResult.state === 'source_unavailable') && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#172033] flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-semibold">
                    {lookupResult.state === 'not_found'
                      ? 'No Attendance Record Found'
                      : 'Authorized Data Source Required'}
                  </p>
                  <p className="text-[#697386] leading-relaxed">{lookupResult.message}</p>
                  {lookupResult.state === 'source_unavailable' && (
                    <button
                      type="button"
                      onClick={() => setShowCalculator(true)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#2457D6] hover:underline"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      Open Optional Attendance Calculator
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* Success State (Authorized Data Returned) */}
          {lookupResult && lookupResult.state === 'found' && lookupResult.record && (
            <div className="rounded-2xl border border-[#E7EAF0] bg-[#F7F8FC] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#697386]">
                    PIN: <strong className="font-mono text-[#172033]">{lookupResult.record.pin}</strong>{' '}
                    • Updated {lookupResult.record.lastUpdated}
                  </p>
                  <p className="text-4xl font-bold tracking-tight text-[#172033] mt-1">
                    {lookupResult.record.overallPercentage}%
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16A37B]/10 text-[#16A37B] px-3 py-1 text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {lookupResult.record.status}
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-[#E7EAF0] overflow-hidden">
                <div
                  className="h-full bg-[#2457D6] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, lookupResult.record.overallPercentage))}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white border border-[#E7EAF0] p-3">
                  <p className="text-[#697386]">Attended Days</p>
                  <p className="text-base font-bold text-[#172033] mt-0.5">
                    {lookupResult.record.attendedDays}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#E7EAF0] p-3">
                  <p className="text-[#697386]">Total Working Days</p>
                  <p className="text-base font-bold text-[#172033] mt-0.5">
                    {lookupResult.record.totalWorkingDays}
                  </p>
                </div>
              </div>

              {lookupResult.record.subjects && lookupResult.record.subjects.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-[#E7EAF0] bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                      <tr>
                        <th className="py-2.5 px-3">Code</th>
                        <th className="py-2.5 px-3">Subject</th>
                        <th className="py-2.5 px-3">Attended</th>
                        <th className="py-2.5 px-3">Conducted</th>
                        <th className="py-2.5 px-3">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {lookupResult.record.subjects.map((s) => (
                        <tr key={s.subjectCode}>
                          <td className="py-2.5 px-3 font-mono font-semibold">{s.subjectCode}</td>
                          <td className="py-2.5 px-3">{s.subjectName}</td>
                          <td className="py-2.5 px-3">{s.attendedDays}</td>
                          <td className="py-2.5 px-3">{s.conductedDays}</td>
                          <td className="py-2.5 px-3 font-semibold">{s.percentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Separate Optional Attendance Calculator */}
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
                  Optional Attendance Calculator
                </p>
                <p className="text-xs text-[#697386]">
                  Estimate your percentage manually — not official SBTET attendance data.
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
