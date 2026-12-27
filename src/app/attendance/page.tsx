'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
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
  Download,
  User,
  Building2,
  BookOpen,
  Calendar,
  TrendingUp,
  Lock,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import type { AttendanceLookupResponse } from '@/app/api/attendance/lookup/route';
import {
  calculateAttendanceEstimate,
  type AttendanceEstimate,
} from '@/lib/attendance/calculator';
import { downloadAttendancePdf } from '@/lib/attendance/pdf';

const CLIENT_CACHE_TTL_MS = 60_000;

function getSafetyMeta(pct: number) {
  if (pct >= 75) {
    return {
      label: 'Safe',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      barClass: 'bg-emerald-500',
      textClass: 'text-emerald-600',
    };
  }
  if (pct >= 65) {
    return {
      label: 'At risk',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-600',
    };
  }
  return {
    label: 'Critical',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    barClass: 'bg-rose-500',
    textClass: 'text-rose-600',
  };
}

export default function AttendancePage() {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<AttendanceLookupResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  // Short-lived private in-memory cache + in-flight deduplication
  const cacheRef = useRef<Map<string, { data: AttendanceLookupResponse; ts: number; at: string }>>(
    new Map()
  );
  const inFlightPinRef = useRef<string | null>(null);

  // Secondary Manual Calculator Fallback
  const [showCalculator, setShowCalculator] = useState(false);
  const [workingDays, setWorkingDays] = useState('');
  const [attendedDays, setAttendedDays] = useState('');
  const [targetPct, setTargetPct] = useState('75');
  const [estimate, setEstimate] = useState<AttendanceEstimate | null>(null);

  async function runLookup(targetPin: string, bypassCache = false) {
    const normalized = targetPin.trim().toUpperCase();
    if (!normalized || inFlightPinRef.current === normalized) return;

    if (!bypassCache) {
      const cached = cacheRef.current.get(normalized);
      if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
        setNetworkError(null);
        setLookupResult(cached.data);
        setLastFetchedAt(cached.at);
        return;
      }
    }

    inFlightPinRef.current = normalized;
    setLoading(true);
    setNetworkError(null);

    try {
      const res = await fetch('/api/attendance/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: normalized }),
      });
      const data: AttendanceLookupResponse = await res.json();
      setLookupResult(data);
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (data.state === 'found') {
        cacheRef.current.set(normalized, { data, ts: Date.now(), at: timeLabel });
        setLastFetchedAt(timeLabel);
      }
    } catch {
      setLookupResult(null);
      setNetworkError(
        'Unable to reach the attendance server. Please check your internet connection and retry.'
      );
    } finally {
      inFlightPinRef.current = null;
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

  const insight = useMemo(() => {
    if (!record || record.totalWorkingDays <= 0) return null;
    return calculateAttendanceEstimate({
      workingDays: record.totalWorkingDays,
      attendedDays: record.attendedDays,
      targetPct: 75,
    });
  }, [record]);

  const tableData = useMemo(() => {
    if (!record) return null;
    if (record.subjects && record.subjects.length > 0) {
      const rows = record.subjects.map((s) => ({
        key: s.subjectCode,
        label: s.subjectName ? `${s.subjectName} (${s.subjectCode})` : s.subjectCode,
        conducted: s.conductedDays,
        attended: s.attendedDays,
        missed: Math.max(0, s.conductedDays - s.attendedDays),
        percentage: s.percentage,
      }));
      const totalConducted = rows.reduce((a, r) => a + r.conducted, 0);
      const totalAttended = rows.reduce((a, r) => a + r.attended, 0);
      return {
        mode: 'subjects' as const,
        title: 'Subject-wise Attendance',
        subtitle: 'Weighted overall attendance calculated from total attended / total conducted.',
        colHeader: 'Subject',
        rows,
        totalConducted,
        totalAttended,
        totalMissed: Math.max(0, totalConducted - totalAttended),
        weightedPercentage:
          totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 0,
      };
    }

    if (record.monthly && record.monthly.length > 0) {
      const rows = record.monthly.map((m) => ({
        key: m.month,
        label: m.month,
        conducted: m.workingDays,
        attended: m.attendedDays,
        missed: Math.max(0, m.workingDays - m.attendedDays),
        percentage: m.percentage,
      }));
      const totalConducted = rows.reduce((a, r) => a + r.conducted, 0);
      const totalAttended = rows.reduce((a, r) => a + r.attended, 0);
      return {
        mode: 'monthly' as const,
        title: 'Monthly Attendance Report',
        subtitle:
          'SBTET Telangana provides biometric day-wise & month-wise attendance (subject-wise breakdown is not exposed by the public SBTET portal).',
        colHeader: 'Month',
        rows,
        totalConducted,
        totalAttended,
        totalMissed: Math.max(0, totalConducted - totalAttended),
        weightedPercentage:
          totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 0,
      };
    }

    return null;
  }, [record]);

  const missedDays = record
    ? typeof record.absentDays === 'number'
      ? record.absentDays
      : Math.max(0, record.totalWorkingDays - record.attendedDays)
    : 0;

  const safetyMeta = record ? getSafetyMeta(record.overallPercentage) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#697386] hover:text-[#2457D6] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* Compact Hero + PIN Lookup Card */}
        <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,32,51,0.04)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#2457D6]/8 border border-[#2457D6]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#2457D6]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6D28D9]" />
                Telangana Polytechnic Attendance
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
                Track Your SBTET Attendance
              </h1>
              <p className="text-sm text-[#697386]">
                Enter your Polytechnic PIN to retrieve your live attendance summary, safety status,
                and detailed report.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="poly-pin"
              className="block text-xs font-semibold text-[#172033]"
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
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2457D6] to-[#5B3CE8] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold px-6 py-3 shadow-[0_4px_14px_rgba(36,87,214,0.22)] transition-all active:scale-[0.99] shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Track Attendance
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-[#697386]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                No login or SBTET password required
              </span>
              <span>•</span>
              <span>PIN is automatically normalized (DDCCC-BBB-RRR)</span>
              <span>•</span>
              <span>Private lookup — never publicly cached</span>
            </div>
          </form>

          {/* Skeleton Loading State */}
          {loading && (
            <div className="space-y-4 pt-2 animate-pulse" aria-label="Loading attendance">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="h-20 rounded-xl bg-[#F1F4F9]" />
                <div className="h-20 rounded-xl bg-[#F1F4F9]" />
                <div className="h-20 rounded-xl bg-[#F1F4F9]" />
                <div className="h-20 rounded-xl bg-[#F1F4F9]" />
              </div>
              <div className="h-40 rounded-xl bg-[#F1F4F9]" />
            </div>
          )}

          {/* Network Error State */}
          {networkError && !loading && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Server Connection Failure</p>
                  <p className="mt-0.5">{networkError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => runLookup(pin, true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 font-semibold shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          )}

          {/* Unauthorized State */}
          {lookupResult && !loading && lookupResult.state === 'unauthorized' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-start gap-2.5">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Access Not Authorized</p>
                <p className="mt-0.5">{lookupResult.message}</p>
              </div>
            </div>
          )}

          {/* Invalid PIN / Invalid Response / Server Error */}
          {lookupResult &&
            !loading &&
            (lookupResult.state === 'invalid_pin' ||
              lookupResult.state === 'invalid_response' ||
              lookupResult.state === 'server_error') && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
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
                {lookupResult.state !== 'invalid_pin' && (
                  <button
                    type="button"
                    onClick={() => runLookup(pin, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 font-semibold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}

          {/* Not Found / Source Unavailable */}
          {lookupResult &&
            !loading &&
            (lookupResult.state === 'not_found' ||
              lookupResult.state === 'source_unavailable') && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#172033] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {lookupResult.state === 'not_found'
                        ? 'Student Record Not Found'
                        : 'Attendance Data Unavailable'}
                    </p>
                    <p className="text-[#697386] leading-relaxed">{lookupResult.message}</p>
                  </div>
                </div>
                {lookupResult.state === 'source_unavailable' && (
                  <button
                    type="button"
                    onClick={() => runLookup(pin, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 font-semibold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Attendance Dashboard (Shown ONLY when authorized live data is retrieved) */}
        {record && safetyMeta && !loading && (
          <div className="space-y-6">
            {/* 1. Student Information Card + Actions */}
            <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-[0_2px_10px_rgba(23,32,51,0.04)]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2457D6]/10 to-[#6D28D9]/10 text-[#2457D6]">
                      <User className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#172033]">
                        {record.studentName || 'Polytechnic Student'}
                      </h2>
                      <p className="text-xs font-mono text-[#697386]">{record.pin}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${safetyMeta.badgeClass}`}
                    >
                      {record.overallPercentage >= 75 ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {safetyMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#697386]">
                    {(record.collegeName || record.collegeCode) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#2457D6]" />
                        {record.collegeName || `College Code ${record.collegeCode}`}
                      </span>
                    )}
                    {record.branchCode && (
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-[#6D28D9]" />
                        Branch: {record.branchCode}
                      </span>
                    )}
                    {(record.semester || record.scheme) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#2457D6]" />
                        {[record.semester, record.scheme, record.academicYear]
                          .filter(Boolean)
                          .join(' • ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => runLookup(record.pin, true)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7EAF0] hover:border-[#2457D6] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] transition-colors"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAttendancePdf(record, insight)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] text-white px-4 py-2 text-xs font-semibold transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>

              {(record.lastUpdated || lastFetchedAt) && (
                <p className="mt-3 pt-3 border-t border-[#E7EAF0] text-[11px] text-[#697386]">
                  {record.lastUpdated ? `SBTET Updated: ${record.lastUpdated}` : ''}
                  {record.lastUpdated && lastFetchedAt ? ' • ' : ''}
                  {lastFetchedAt ? `Retrieved at ${lastFetchedAt}` : ''}
                </p>
              )}
            </section>

            {/* 2. Overall Progress + 4 Summary Cards */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col items-center justify-center text-center space-y-3">
                <AttendanceRing percentage={record.overallPercentage} size={144} />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#172033]">{record.status}</p>
                  {typeof record.semesterWorkingDays === 'number' &&
                    typeof record.semesterPercentage === 'number' && (
                      <p className="text-xs text-[#697386]">
                        Full semester progress: {record.attendedDays} /{' '}
                        {record.semesterWorkingDays} days ({record.semesterPercentage}%)
                      </p>
                    )}
                </div>
              </div>

              <div className="lg:col-span-2 grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col justify-between">
                  <span className="text-xs font-medium text-[#697386]">Overall attendance</span>
                  <span className={`text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${safetyMeta.textClass}`}>
                    {record.overallPercentage}%
                  </span>
                  <span className="text-[11px] text-[#697386] mt-1">Target: 75% minimum</span>
                </div>

                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col justify-between">
                  <span className="text-xs font-medium text-[#697386]">Classes conducted</span>
                  <span className="text-2xl sm:text-3xl font-bold tabular-nums text-[#172033] mt-2">
                    {record.totalWorkingDays}
                  </span>
                  <span className="text-[11px] text-[#697386] mt-1">Working days recorded</span>
                </div>

                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col justify-between">
                  <span className="text-xs font-medium text-[#697386]">Classes attended</span>
                  <span className="text-2xl sm:text-3xl font-bold tabular-nums text-emerald-600 mt-2">
                    {record.attendedDays}
                  </span>
                  <span className="text-[11px] text-[#697386] mt-1">Marked present</span>
                </div>

                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col justify-between">
                  <span className="text-xs font-medium text-[#697386]">Classes missed</span>
                  <span className="text-2xl sm:text-3xl font-bold tabular-nums text-rose-600 mt-2">
                    {missedDays}
                  </span>
                  <span className="text-[11px] text-[#697386] mt-1">Marked absent</span>
                </div>
              </div>
            </section>

            {/* 3. Attendance Safety Indicator + Recovery / Safe Bunk Insight */}
            {insight && insight.valid && (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#172033]">
                      Attendance Safety Indicator
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${safetyMeta.badgeClass}`}
                    >
                      {safetyMeta.label}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-[#F7F8FC] px-3 py-2">
                      <span className="font-semibold text-emerald-700">Safe</span>
                      <span className="text-[#697386]">75% and above</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#F7F8FC] px-3 py-2">
                      <span className="font-semibold text-amber-700">At risk</span>
                      <span className="text-[#697386]">65% – 74.99%</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#F7F8FC] px-3 py-2">
                      <span className="font-semibold text-rose-700">Critical</span>
                      <span className="text-[#697386]">Below 65%</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E7EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(23,32,51,0.04)] flex flex-col justify-between space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#6D28D9]" />
                    <h3 className="text-sm font-semibold text-[#172033]">
                      {record.overallPercentage >= 75
                        ? 'Safe Bunk Insight'
                        : 'Attendance Recovery'}
                    </h3>
                  </div>

                  {record.overallPercentage >= 75 ? (
                    <div className="space-y-1.5">
                      <p className="text-2xl font-bold tabular-nums text-emerald-600">
                        {insight.canMissDays} more {insight.canMissDays === 1 ? 'day' : 'days'}
                      </p>
                      <p className="text-xs text-[#697386] leading-relaxed">
                        You can miss up to <strong>{insight.canMissDays}</strong> upcoming working{' '}
                        {insight.canMissDays === 1 ? 'day' : 'days'} and still stay at or above 75%.
                        Missing the next 1 day would bring your attendance to{' '}
                        <strong>{insight.ifMissNextDayPct}%</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-2xl font-bold tabular-nums text-[#2457D6]">
                        {insight.additionalDaysNeeded} more{' '}
                        {insight.additionalDaysNeeded === 1 ? 'day' : 'days'}
                      </p>
                      <p className="text-xs text-[#697386] leading-relaxed">
                        Attend the next <strong>{insight.additionalDaysNeeded}</strong> consecutive
                        working {insight.additionalDaysNeeded === 1 ? 'day' : 'days'} to reach the
                        75% target. Missing the next 1 day would lower it to{' '}
                        <strong>{insight.ifMissNextDayPct}%</strong>.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 4. Subject-wise / Monthly Attendance Table */}
            {tableData && (
              <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-[0_2px_10px_rgba(23,32,51,0.04)] space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#172033]">{tableData.title}</h3>
                  <p className="text-xs text-[#697386]">{tableData.subtitle}</p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#E7EAF0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">{tableData.colHeader}</th>
                        <th className="py-3 px-4 font-semibold text-right">Conducted</th>
                        <th className="py-3 px-4 font-semibold text-right">Present</th>
                        <th className="py-3 px-4 font-semibold text-right">Missed</th>
                        <th className="py-3 px-4 font-semibold text-right">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {tableData.rows.map((row) => {
                        const rowMeta = getSafetyMeta(row.percentage);
                        const barWidth = Math.max(0, Math.min(100, row.percentage));
                        return (
                          <tr key={row.key} className="hover:bg-[#F7F8FC]/60 transition-colors">
                            <td className="py-3 px-4 font-medium text-[#172033]">
                              <div className="space-y-1.5">
                                <span>{row.label}</span>
                                <div className="h-1.5 w-full max-w-[180px] rounded-full bg-[#E7EAF0] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${rowMeta.barClass}`}
                                    style={{ width: `${barWidth}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-[#172033]">
                              {row.conducted}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-emerald-600 font-medium">
                              {row.attended}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-rose-600">
                              {row.missed}
                            </td>
                            <td className={`py-3 px-4 text-right tabular-nums font-bold ${rowMeta.textClass}`}>
                              {row.percentage}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-[#F7F8FC] border-t border-[#E7EAF0] font-bold text-[#172033]">
                      <tr>
                        <td className="py-3 px-4">Total (Weighted)</td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {tableData.totalConducted}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-emerald-600">
                          {tableData.totalAttended}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-rose-600">
                          {tableData.totalMissed}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#2457D6]">
                          {tableData.weightedPercentage}%
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            )}

            {/* 5. Daily Attendance Log */}
            {record.daily && record.daily.length > 0 && (
              <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-[0_2px_10px_rgba(23,32,51,0.04)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#172033]">Daily Attendance Log</h3>
                  <span className="text-xs text-[#697386]">{record.daily.length} recorded days</span>
                </div>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E7EAF0]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Date</th>
                        <th className="py-2.5 px-4 font-semibold">Day</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {record.daily.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 px-4 font-mono text-[#172033]">{d.date}</td>
                          <td className="py-2.5 px-4 text-[#697386]">{d.day}</td>
                          <td className="py-2.5 px-4 text-right font-semibold">
                            <span
                              className={
                                d.status === 'Present'
                                  ? 'text-emerald-600'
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

        {/* Secondary Manual Attendance Calculator Fallback */}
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
                  What-If Attendance Estimator (Optional)
                </p>
                <p className="text-xs text-[#697386]">
                  Manual estimate tool — separate from live SBTET records.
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
                    <span className="text-2xl font-bold tabular-nums text-[#172033]">
                      {estimate.percentage}%
                    </span>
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
