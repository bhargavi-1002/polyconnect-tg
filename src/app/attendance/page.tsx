'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  RefreshCw,
  Download,
  User,
  Building2,
  BookOpen,
  Calendar,
  TrendingUp,
  Lock,
  Share2,
  Image as ImageIcon,
  Trash2,
  Eye,
  EyeOff,
  WifiOff,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import { MonthlyChart } from '@/components/MonthlyChart';
import type { AttendanceLookupResponse } from '@/app/api/attendance/lookup/route';
import { calculateAttendanceEstimate } from '@/lib/attendance/calculator';
import { ATTENDANCE_THRESHOLDS, getAttendanceStatus } from '@/lib/attendance/config';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
  SBTET_PIN_REGEX,
} from '@/lib/attendance/pin';
import { downloadAttendancePdf } from '@/lib/attendance/pdf';
import { buildAttendanceShareText, renderAttendanceShareImage } from '@/lib/attendance/share';

const CLIENT_CACHE_TTL_MS = 60_000;

export default function AttendancePage() {
  const [pin, setPin] = useState('');
  const [pinTouched, setPinTouched] = useState(false);
  const [rememberPin, setRememberPin] = useState(false);
  const [hasSavedPin, setHasSavedPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<AttendanceLookupResponse | null>(null);
  const [networkError, setNetworkError] = useState<{ offline: boolean; message: string } | null>(
    null
  );
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  const [includePinInShare, setIncludePinInShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const cacheRef = useRef<Map<string, { data: AttendanceLookupResponse; ts: number; at: string }>>(
    new Map()
  );
  const inFlightPinRef = useRef<string | null>(null);

  const inlinePinError = useMemo(() => {
    if (!pinTouched || !pin.trim()) return null;
    if (!SBTET_PIN_REGEX.test(pin.trim().toUpperCase())) {
      return 'Expected format: DDCCC-BBB-RRR (example: 24001-CS-001).';
    }
    return null;
  }, [pin, pinTouched]);

  const runLookup = useCallback(async (targetPin: string, bypassCache = false) => {
    const normalized = targetPin.trim().toUpperCase();
    if (!normalized || inFlightPinRef.current === normalized) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLookupResult(null);
      setNetworkError({
        offline: true,
        message: 'You appear to be offline. Connect to the internet and tap Retry.',
      });
      return;
    }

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
    setShareFeedback(null);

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
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      setLookupResult(null);
      setNetworkError({
        offline: isOffline,
        message: isOffline
          ? 'You appear to be offline. Connect to the internet and tap Retry.'
          : 'Unable to reach the attendance server. Please check your connection and retry.',
      });
    } finally {
      inFlightPinRef.current = null;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_PIN_STORAGE_KEY);
      if (saved) {
        const formattedSaved = formatSbtetPinInput(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate remembered PIN on mount
        setPin(formattedSaved);
        setRememberPin(true);
        setHasSavedPin(true);
      }

      const pending = window.sessionStorage.getItem(PENDING_PIN_SESSION_KEY);
      if (pending) {
        window.sessionStorage.removeItem(PENDING_PIN_SESSION_KEY);
        const formattedPending = formatSbtetPinInput(pending);
        setPin(formattedPending);
        setPinTouched(true);
        runLookup(formattedPending);
      }
    } catch {
      // Ignore storage errors
    }
  }, [runLookup]);

  function handlePinChange(rawValue: string) {
    setPin(formatSbtetPinInput(rawValue));
  }

  function handleRememberToggle(checked: boolean) {
    setRememberPin(checked);
    try {
      if (checked && pin.trim()) {
        window.localStorage.setItem(SAVED_PIN_STORAGE_KEY, formatSbtetPinInput(pin));
        setHasSavedPin(true);
      } else if (!checked) {
        window.localStorage.removeItem(SAVED_PIN_STORAGE_KEY);
        setHasSavedPin(false);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function handleClearSavedPin() {
    try {
      window.localStorage.removeItem(SAVED_PIN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setRememberPin(false);
    setHasSavedPin(false);
    setPin('');
    setPinTouched(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinTouched(true);
    const formatted = formatSbtetPinInput(pin);
    setPin(formatted);
    if (!SBTET_PIN_REGEX.test(formatted)) {
      return;
    }
    if (rememberPin && formatted) {
      try {
        window.localStorage.setItem(SAVED_PIN_STORAGE_KEY, formatted);
        setHasSavedPin(true);
      } catch {
        // Ignore storage errors
      }
    }
    runLookup(formatted);
  }

  const record = lookupResult?.state === 'found' ? lookupResult.record : undefined;

  const insight = useMemo(() => {
    if (!record || record.totalWorkingDays <= 0) return null;
    return calculateAttendanceEstimate({
      workingDays: record.totalWorkingDays,
      attendedDays: record.attendedDays,
      targetPct: ATTENDANCE_THRESHOLDS.safeMinPct,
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
        subtitle: 'Weighted overall attendance from total attended / total conducted.',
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
        subtitle: 'Month-wise biometric attendance returned by SBTET Telangana.',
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

  const statusMeta = record ? getAttendanceStatus(record.overallPercentage) : null;

  const verdictText = useMemo(() => {
    if (!record || !statusMeta) return '';
    if (record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct && insight?.valid) {
      return `You are safe. You can miss ${insight.canMissDays} ${insight.canMissDays === 1 ? 'class' : 'classes'}.`;
    }
    if (statusMeta.key === 'condonation' && insight?.valid) {
      return `Condonation zone. Attend ${insight.additionalDaysNeeded} more ${insight.additionalDaysNeeded === 1 ? 'day' : 'days'} to reach 75%.`;
    }
    if (insight?.valid) {
      return `Attendance shortage. Attend ${insight.additionalDaysNeeded} more ${insight.additionalDaysNeeded === 1 ? 'day' : 'days'} to reach 75%.`;
    }
    return statusMeta.label;
  }, [record, statusMeta, insight]);

  async function handleShareText() {
    if (!record) return;
    const text = buildAttendanceShareText(record, { includePin: includePinInShare });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'SBTET Connect Attendance', text });
        setShareFeedback('Shared!');
        return;
      }
      await navigator.clipboard.writeText(text);
      setShareFeedback('Summary copied to clipboard.');
    } catch {
      setShareFeedback('Unable to share on this browser.');
    }
  }

  async function handleShareImage() {
    if (!record) return;
    const blob = await renderAttendanceShareImage(record, { includePin: includePinInShare });
    if (!blob) {
      setShareFeedback('Could not generate image.');
      return;
    }

    const file = new File([blob], 'sbtet-attendance-summary.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'SBTET Connect Attendance',
          files: [file],
        });
        setShareFeedback('Image shared!');
        return;
      }
    } catch {
      // Fallback to download below
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sbtet-attendance-summary.png';
    a.click();
    URL.revokeObjectURL(url);
    setShareFeedback('Image downloaded.');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main
        id="main-content"
        className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors py-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* PIN Lookup Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Check Your Attendance
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Enter your Polytechnic PIN (example: <code className="font-mono">24001-CS-001</code>)
              to view your live attendance status.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <label
              htmlFor="poly-pin"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Polytechnic PIN
            </label>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 space-y-1.5">
                <input
                  id="poly-pin"
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  onBlur={() => setPinTouched(true)}
                  placeholder="e.g., 24001-CS-001"
                  autoComplete="off"
                  aria-invalid={Boolean(inlinePinError)}
                  aria-describedby={inlinePinError ? 'pin-inline-error' : undefined}
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-base font-mono uppercase text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/40 focus:border-indigo-600"
                />
                {inlinePinError && (
                  <p
                    id="pin-inline-error"
                    role="alert"
                    className="text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    {inlinePinError}
                  </p>
                )}
              </div>

              {/* Sticky main CTA on mobile, inline on tablet/desktop */}
              <div className="sticky bottom-[64px] z-20 md:static">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold px-6 py-3 shadow-sm transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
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

            {/* Opt-in Remember PIN & Clear */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-slate-700 dark:text-slate-300 min-h-[48px]">
                <input
                  type="checkbox"
                  checked={rememberPin}
                  onChange={(e) => handleRememberToggle(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                />
                <span>Remember my PIN on this device</span>
              </label>

              {hasSavedPin && (
                <button
                  type="button"
                  onClick={handleClearSavedPin}
                  className="inline-flex min-h-[48px] items-center gap-1.5 px-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear saved PIN
                </button>
              )}
            </div>

            <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
              <span>
                No login or SBTET password is required. Attendance responses are never cached.
              </span>
            </p>
          </form>

          {/* Skeleton Loading State */}
          {loading && (
            <div className="space-y-4 pt-2 animate-pulse" aria-label="Loading attendance">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
          )}

          {/* Offline / Network Error State */}
          {networkError && !loading && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-4 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                {networkError.offline ? (
                  <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">
                    {networkError.offline ? 'You Are Offline' : 'Connection Error'}
                  </p>
                  <p className="mt-0.5">{networkError.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => runLookup(pin, true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-semibold shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          )}

          {/* Unauthorized State */}
          {lookupResult && !loading && lookupResult.state === 'unauthorized' && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-4 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
            >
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
              <div
                role="alert"
                className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-4 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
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
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-semibold shrink-0"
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
              <div
                role="alert"
                className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 p-4 text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {lookupResult.state === 'not_found'
                        ? 'Student Record Not Found'
                        : 'Attendance Source Unavailable'}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lookupResult.message}
                    </p>
                  </div>
                </div>
                {lookupResult.state === 'source_unavailable' && (
                  <button
                    type="button"
                    onClick={() => runLookup(pin, true)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-semibold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Results Dashboard */}
        {record && statusMeta && !loading && (
          <div className="space-y-6" aria-live="polite">
            {/* Student Info + Actions */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                        {record.studentName || 'Polytechnic Student'}
                      </h2>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {record.pin}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.key === 'safe' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : statusMeta.key === 'condonation' ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {(record.collegeName || record.collegeCode) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-400" />
                        {record.collegeName || `College Code ${record.collegeCode}`}
                      </span>
                    )}
                    {record.branchCode && (
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-400" />
                        Branch: {record.branchCode}
                      </span>
                    )}
                    {(record.semester || record.scheme) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-400" />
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
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAttendancePdf(record, insight)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white px-4 py-2 text-xs font-semibold transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>

              {(record.lastUpdated || lastFetchedAt) && (
                <p className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  {record.lastUpdated ? `SBTET Updated: ${record.lastUpdated}` : ''}
                  {record.lastUpdated && lastFetchedAt ? ' • ' : ''}
                  {lastFetchedAt ? `Retrieved at ${lastFetchedAt}` : ''}
                </p>
              )}
            </section>

            {/* Progress Ring + Verdict + Total/Present/Absent Cards */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
                <AttendanceRing percentage={record.overallPercentage} size={156} />
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-50">
                    {verdictText}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {statusMeta.label}: {statusMeta.ruleText}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Working Days
                  </span>
                  <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-2">
                    {record.totalWorkingDays}
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Days Present
                  </span>
                  <span className="text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-2">
                    {record.attendedDays}
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Days Absent
                  </span>
                  <span className="text-3xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-2">
                    {missedDays}
                  </span>
                </div>

                {/* Recovery / Safe Margin + Estimator Link */}
                {insight && insight.valid && (
                  <div className="sm:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Attendance Outlook
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200">
                        {verdictText}
                      </p>
                    </div>
                    <Link
                      href="/estimator"
                      className="inline-flex min-h-[48px] items-center text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:underline shrink-0"
                    >
                      Open Estimator →
                    </Link>
                  </div>
                )}
              </div>
            </section>

            {/* Share Result (PIN hidden by default) */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Share Result
                </p>
                <button
                  type="button"
                  onClick={() => setIncludePinInShare((v) => !v)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400"
                >
                  {includePinInShare ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> PIN visible in share (tap to hide)
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> PIN hidden by default (tap to include)
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {shareFeedback && (
                  <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                    {shareFeedback}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleShareText}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Text
                </button>
                <button
                  type="button"
                  onClick={handleShareImage}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Share Image
                </button>
              </div>
            </section>

            {/* Detailed Report: Compact cards on mobile (<768px), Full Table + Chart on tablet/desktop */}
            {tableData && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {tableData.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {tableData.subtitle}
                  </p>
                </div>

                {/* Compact Mobile Cards (< md) */}
                <div className="md:hidden space-y-3">
                  {tableData.rows.map((row) => {
                    const rowStatus = getAttendanceStatus(row.percentage);
                    const barWidth = Math.max(0, Math.min(100, row.percentage));
                    return (
                      <div
                        key={row.key}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {row.label}
                          </span>
                          <span className={`text-sm font-bold tabular-nums ${rowStatus.textClass}`}>
                            {row.percentage}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${rowStatus.barClass}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          <span>Present: {row.attended}</span>
                          <span>Absent: {row.missed}</span>
                          <span>Total: {row.conducted}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Full Chart + Table on Tablet & Desktop (md+) */}
                <div className="hidden md:block space-y-5">
                  {tableData.mode === 'monthly' && record.monthly && (
                    <MonthlyChart data={record.monthly} />
                  )}
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="py-3 px-4 font-semibold">{tableData.colHeader}</th>
                          <th className="py-3 px-4 font-semibold text-right">Conducted</th>
                          <th className="py-3 px-4 font-semibold text-right">Present</th>
                          <th className="py-3 px-4 font-semibold text-right">Absent</th>
                          <th className="py-3 px-4 font-semibold text-right">Attendance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {tableData.rows.map((row) => {
                          const rowStatus = getAttendanceStatus(row.percentage);
                          const barWidth = Math.max(0, Math.min(100, row.percentage));
                          return (
                            <tr
                              key={row.key}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                                <div className="space-y-1.5">
                                  <span>{row.label}</span>
                                  <div className="h-1.5 w-full max-w-[160px] rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${rowStatus.barClass}`}
                                      style={{ width: `${barWidth}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums text-slate-900 dark:text-slate-100">
                                {row.conducted}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                                {row.attended}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums text-rose-600 dark:text-rose-400">
                                {row.missed}
                              </td>
                              <td
                                className={`py-3 px-4 text-right tabular-nums font-bold ${rowStatus.textClass}`}
                              >
                                {row.percentage}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-50">
                        <tr>
                          <td className="py-3 px-4">Total (Weighted)</td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {tableData.totalConducted}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                            {tableData.totalAttended}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-rose-600 dark:text-rose-400">
                            {tableData.totalMissed}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-indigo-700 dark:text-indigo-400">
                            {tableData.weightedPercentage}%
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {/* Daily Attendance Log */}
            {record.daily && record.daily.length > 0 && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Daily Attendance Log
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {record.daily.length} recorded days
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Date</th>
                        <th className="py-2.5 px-4 font-semibold">Day</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {record.daily.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 px-4 font-mono text-slate-900 dark:text-slate-100">
                            {d.date}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{d.day}</td>
                          <td className="py-2.5 px-4 text-right font-semibold">
                            <span
                              className={
                                d.status === 'Present'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : d.status === 'Absent'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-500 dark:text-slate-400'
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
      </main>

      <Footer />
    </div>
  );
}
