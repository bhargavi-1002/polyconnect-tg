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
  Lock,
  Share2,
  Image as ImageIcon,
  Trash2,
  Eye,
  EyeOff,
  WifiOff,
  ChevronDown,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import { MonthlyChart } from '@/components/MonthlyChart';
import { AttendanceHeatmap } from '@/components/AttendanceHeatmap';
import { ConfettiBurst } from '@/components/ConfettiBurst';
import { ScrollReveal } from '@/components/ScrollReveal';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { BunkPlanner } from '@/components/BunkPlanner';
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
  const [absentFilter, setAbsentFilter] = useState<'Absent' | 'Error' | null>(null);

  const calendarRef = useRef<HTMLDivElement | null>(null);
  const inFlightPinRef = useRef<string | null>(null);

  const inlinePinError = useMemo(() => {
    if (!pinTouched || !pin.trim()) return null;
    if (!SBTET_PIN_REGEX.test(pin.trim().toUpperCase())) {
      return 'Expected format: DDCCC-BBB-RRR (example: 24001-CS-001).';
    }
    return null;
  }, [pin, pinTouched]);

  const runLookup = useCallback(async (targetPin: string) => {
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

    inFlightPinRef.current = normalized;
    setLoading(true);
    setNetworkError(null);
    setShareFeedback(null);
    setAbsentFilter(null);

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

  const absentBreakdown = useMemo(() => {
    if (!record) return null;
    const dailyAbsentDates = (record.daily ?? [])
      .filter((d) => d.status === 'Absent')
      .map((d) => d.date);
    const dailyErrorDates = (record.daily ?? [])
      .filter((d) => d.status === 'Error')
      .map((d) => d.date);
    const absentCount =
      record.monthly && record.monthly.length > 0
        ? record.monthly.reduce(
            (acc, m) => acc + (typeof m.absentDays === 'number' ? m.absentDays : 0),
            0
          )
        : dailyAbsentDates.length;
    const errorCount =
      record.monthly && record.monthly.length > 0
        ? record.monthly.reduce(
            (acc, m) => acc + (typeof m.errorDays === 'number' ? m.errorDays : 0),
            0
          )
        : dailyErrorDates.length;
    return {
      absentCount,
      errorCount,
      dailyAbsentDates,
      dailyErrorDates,
      matchesSummary: absentCount + errorCount === missedDays,
    };
  }, [record, missedDays]);

  function handleToggleAbsentFilter(kind: 'Absent' | 'Error') {
    setAbsentFilter((prev) => {
      const next = prev === kind ? null : kind;
      if (next && calendarRef.current) {
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        calendarRef.current.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
      }
      return next;
    });
  }

  const verdictText = useMemo(() => {
    if (!record || !statusMeta) return '';
    if (record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct && insight?.valid) {
      return insight.canMissDays > 0
        ? `You can bunk ${insight.canMissDays} ${insight.canMissDays === 1 ? 'day' : 'days'}`
        : '0 days left to bunk';
    }
    if (insight?.valid) {
      return `Need ${insight.additionalDaysNeeded} more ${insight.additionalDaysNeeded === 1 ? 'day' : 'days'} for 75%`;
    }
    return statusMeta.label;
  }, [record, statusMeta, insight]);

  const verdictNote = useMemo(() => {
    if (!record || !statusMeta) return '';
    if (record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct && insight?.valid) {
      return insight.canMissDays > 0
        ? "Nice work — you're safely on track!"
        : 'Right on track — keep the streak going!';
    }
    if (insight?.valid) {
      return "You've got this — stay consistent!";
    }
    return '';
  }, [record, statusMeta, insight]);

  const mobileActionSentence = useMemo(() => {
    if (!record || !statusMeta) return '';
    if (record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct && insight?.valid) {
      return insight.canMissDays > 0
        ? `You can miss up to ${insight.canMissDays} working ${insight.canMissDays === 1 ? 'day' : 'days'} and stay above 75%.`
        : 'You are right at 75%. Attend the next working day to build a buffer.';
    }
    if (insight?.valid) {
      return `Attend ${insight.additionalDaysNeeded} more working ${insight.additionalDaysNeeded === 1 ? 'day' : 'days'} in a row to reach 75%.`;
    }
    return statusMeta.label;
  }, [record, statusMeta, insight]);

  async function handleShareText() {
    if (!record) return;
    const text = buildAttendanceShareText(record, { includePin: includePinInShare });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My Attendance Summary', text });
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
          title: 'My Attendance Summary',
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
        className="flex-1 w-full max-w-[1200px] mx-auto px-4 py-4 space-y-3 md:px-6 lg:px-8 md:py-10 md:space-y-6 animate-page-enter"
      >
        <Link
          href="/"
          className="group inline-flex min-h-[48px] md:min-h-0 items-center gap-1.5 text-sm md:text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors py-1"
        >
          <ArrowLeft className="h-4 w-4 md:h-3.5 md:w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" /> Back to Home
        </Link>

        {/* PIN Lookup Card */}
        <section className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-6 shadow-sm space-y-3 md:space-y-4">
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
              className="block text-sm md:text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Polytechnic PIN
            </label>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1">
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
              </div>

              {/* Sticky main CTA on mobile before results load, static afterwards */}
              <div className={record ? 'md:static' : 'sticky bottom-[64px] z-20 md:static'}>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-semibold px-6 py-3 shadow-md transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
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

            {inlinePinError && (
              <p
                id="pin-inline-error"
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {inlinePinError}
              </p>
            )}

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

          {/* Animated Progress Ring + Skeleton Loading State */}
          {loading && (
            <div className="space-y-4 pt-3" aria-label="Loading attendance">
              <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <div className="relative h-12 w-12 shrink-0">
                  <svg className="h-12 w-12 -rotate-90 animate-spin" viewBox="0 0 48 48" aria-hidden="true">
                    <circle
                      cx="24"
                      cy="24"
                      r="18"
                      fill="none"
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeWidth="4"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="18"
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="113"
                      strokeDashoffset="40"
                    />
                  </svg>
                </div>
                <div className="space-y-1.5 flex-1 animate-pulse">
                  <div className="h-3.5 w-44 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-pulse">
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="h-36 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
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
                onClick={() => runLookup(pin)}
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
                    onClick={() => runLookup(pin)}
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
                    onClick={() => runLookup(pin)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-semibold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Results Dashboard (Single-Column Full-Width Stack) */}
        {record && statusMeta && !loading && (
          <div className="space-y-3 md:space-y-6" aria-live="polite">
            <ConfettiBurst
              active={record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct}
            />

            {/* 1. Compact Header with Student Name & PIN (+ Desktop Actions) */}
            <section className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white md:bg-white/85 dark:bg-slate-900 md:dark:bg-slate-900/75 md:backdrop-blur-md p-4 md:p-6 shadow-sm space-y-3 md:space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
                <div className="space-y-1.5 md:space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between md:justify-start gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="hidden md:flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0">
                        <User className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                          {record.studentName || 'Polytechnic Student'}
                        </h2>
                        <p className="text-sm md:text-xs font-mono text-slate-500 dark:text-slate-400">
                          {record.pin}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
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

                  <div className="hidden md:flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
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
                    onClick={() => runLookup(record.pin)}
                    disabled={loading}
                    className="flex-1 md:flex-initial inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 active:scale-[0.98] px-4 py-2 text-sm md:text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all duration-150"
                  >
                    <RefreshCw className={`h-4 w-4 md:h-3.5 md:w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAttendancePdf(record, insight)}
                    className="flex-1 md:flex-initial inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 active:scale-[0.98] text-white px-4 py-2 text-sm md:text-xs font-semibold shadow-sm hover:shadow transition-all duration-150"
                  >
                    <Download className="h-4 w-4 md:h-3.5 md:w-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>

              {(record.lastUpdated || lastFetchedAt) && (
                <p className="hidden md:block pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  {record.lastUpdated
                    ? `Summary Synced: ${record.lastUpdated} (daily logs may include newer dates)`
                    : ''}
                  {record.lastUpdated && lastFetchedAt ? ' • ' : ''}
                  {lastFetchedAt ? `Retrieved at ${lastFetchedAt}` : ''}
                </p>
              )}
            </section>

            {/* 2 & 3. Main Attendance Card + 4. Three Tiles */}
            <section className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[repeat(12,minmax(0,1fr))] gap-3 md:gap-5 items-stretch">
              <div className="lg:col-span-5 min-w-0 h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-6 shadow-sm flex flex-col items-stretch md:items-center justify-center md:text-center space-y-3">
                {/* Mobile-only main card: large %, status in words & colour, progress bar, 1 plain action sentence */}
                <div className="md:hidden space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`text-4xl font-extrabold tracking-tight tabular-nums ${statusMeta.textClass}`}>
                      {record.overallPercentage}%
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.key === 'safe' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : statusMeta.key === 'condonation' ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="relative h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{
                        width: `${Math.max(0, Math.min(100, record.overallPercentage))}%`,
                        backgroundColor: statusMeta.ringStroke,
                      }}
                    />
                    <span
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-400/80 dark:bg-slate-500"
                      style={{ left: '75%' }}
                    />
                  </div>

                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                    {mobileActionSentence}
                  </p>
                </div>

                {/* Desktop-only ring & verdict (unchanged) */}
                <div className="hidden md:flex flex-col items-center justify-center text-center space-y-3">
                  <AttendanceRing percentage={record.overallPercentage} size={156} />
                  <div className="space-y-1">
                    {verdictNote && (
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {verdictNote}
                      </p>
                    )}
                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                      {verdictText}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 min-w-0 flex flex-col">
                <div className="flex-1 grid grid-cols-3 md:grid-cols-[repeat(3,minmax(0,1fr))] gap-3 md:gap-4 items-stretch">
                  <div className="order-3 md:order-1 h-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 md:p-5 shadow-sm md:hover:-translate-y-0.5 md:hover:shadow-md transition-[transform,box-shadow,border-color] duration-200 flex flex-col items-center justify-center text-center gap-1.5 md:gap-2">
                    <span className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <span className="md:hidden text-sm font-medium text-slate-600 dark:text-slate-300">
                      Working
                    </span>
                    <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Working Days
                    </span>
                    <span className="text-2xl md:text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                      <AnimatedNumber value={record.totalWorkingDays} />
                    </span>
                  </div>

                  <div className="order-1 md:order-2 h-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 md:p-5 shadow-sm md:hover:-translate-y-0.5 md:hover:shadow-md transition-[transform,box-shadow,border-color] duration-200 flex flex-col items-center justify-center text-center gap-1.5 md:gap-2">
                    <span className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <span className="md:hidden text-sm font-medium text-slate-600 dark:text-slate-300">
                      Present
                    </span>
                    <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                      Days Present
                    </span>
                    <span className="text-2xl md:text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      <AnimatedNumber value={record.attendedDays} />
                    </span>
                    {record.totalWorkingDays > 0 && (
                      <div
                        className="hidden md:block h-1.5 w-full max-w-[110px] rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out"
                          style={{
                            width: `${Math.min(100, Math.round((record.attendedDays / record.totalWorkingDays) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div
                    className="order-2 md:order-3 h-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 md:p-5 shadow-sm md:hover:-translate-y-0.5 md:hover:shadow-md transition-[transform,box-shadow,border-color] duration-200 flex flex-col items-center justify-center text-center gap-1.5 md:gap-2.5"
                  >
                    <span className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                      <XCircle className="h-4 w-4" />
                    </span>
                    <span className="md:hidden text-sm font-medium text-slate-600 dark:text-slate-300">
                      Absent
                    </span>
                    <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                      Days Absent
                    </span>
                    <span className="text-2xl md:text-3xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                      <AnimatedNumber value={missedDays} />
                    </span>

                    {absentBreakdown && absentBreakdown.errorCount > 0 && (
                      <div className="w-full space-y-2.5 pt-1">
                        {absentBreakdown.matchesSummary ? (
                          <>
                            {/* Thin two-part bar: red for absent, purple for error */}
                            <div
                              className="h-1.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800"
                              aria-hidden="true"
                            >
                              {absentBreakdown.absentCount > 0 && (
                                <div
                                  style={{
                                    width: `${(absentBreakdown.absentCount / Math.max(1, missedDays)) * 100}%`,
                                    backgroundColor: '#fb7185',
                                  }}
                                  className="h-full transition-[width] duration-200"
                                />
                              )}
                              {absentBreakdown.errorCount > 0 && (
                                <div
                                  style={{
                                    width: `${(absentBreakdown.errorCount / Math.max(1, missedDays)) * 100}%`,
                                    backgroundColor: '#c084fc',
                                  }}
                                  className="h-full transition-[width] duration-200"
                                />
                              )}
                            </div>

                            <div className="flex flex-wrap justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleAbsentFilter('Absent')}
                                aria-pressed={absentFilter === 'Absent'}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                  absentFilter === 'Absent'
                                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-400'
                                }`}
                              >
                                <span className="h-2 w-2 rounded-full bg-[#fb7185] shrink-0" />
                                Absent {absentBreakdown.absentCount}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleAbsentFilter('Error')}
                                aria-pressed={absentFilter === 'Error'}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                  absentFilter === 'Error'
                                    ? 'border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-purple-400'
                                }`}
                              >
                                <span className="h-2 w-2 rounded-full bg-[#c084fc] shrink-0" />
                                Error {absentBreakdown.errorCount}
                              </button>
                            </div>

                            {absentFilter && (
                              <div className="animate-reveal pt-1 space-y-1.5 text-xs border-t border-slate-100 dark:border-slate-800">
                                {absentFilter === 'Error' && (
                                  <p className="text-purple-700 dark:text-purple-300 leading-relaxed">
                                    Recorded as an error and counted as absent in SBTET&apos;s summary. Please check with your college.
                                  </p>
                                )}
                                <div className="flex flex-wrap justify-center gap-1">
                                  {(absentFilter === 'Absent'
                                    ? absentBreakdown.dailyAbsentDates
                                    : absentBreakdown.dailyErrorDates
                                  ).map((date) => (
                                    <span
                                      key={date}
                                      className="font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 text-slate-700 dark:text-slate-300"
                                    >
                                      {date}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                            Summary shows {missedDays} absent, while logs show {absentBreakdown.absentCount} absent and {absentBreakdown.errorCount} error.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              </section>

            {/* Calendar (Full Width) */}
            {record.daily && record.daily.length > 0 && (
              <ScrollReveal delayMs={60}>
                <div ref={calendarRef} className="scroll-mt-6">
                  <AttendanceHeatmap daily={record.daily} highlightStatus={absentFilter} />
                </div>
              </ScrollReveal>
            )}

            {/* Share Result (PIN hidden by default) */}
            <ScrollReveal delayMs={60}>
              <section className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 active:scale-[0.98] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all duration-150"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Text
                </button>
                <button
                  type="button"
                  onClick={handleShareImage}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-600 active:scale-[0.98] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all duration-150"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Share Image
                </button>
              </div>
              </section>
            </ScrollReveal>

            {/* Student Attendance Summary (Full Width, after Share) */}
            {record.monthly && record.monthly.length > 0 && (
              <ScrollReveal delayMs={60}>
                <MonthlyChart
                  key={record.pin}
                  data={record.monthly}
                  daily={record.daily}
                  overallPercentage={record.overallPercentage}
                />
              </ScrollReveal>
            )}

            {/* Subject-wise Report (desktop table unchanged; mobile stacked collapsible) */}
            {record.subjects && record.subjects.length > 0 && tableData && (
              <ScrollReveal delayMs={60}>
                <section className="hidden md:block min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {tableData.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {tableData.subtitle}
                  </p>
                </div>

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
                        return (
                          <tr
                            key={row.key}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                              {row.label}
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
                  </table>
                </div>
                </section>

                <details className="md:hidden group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                  <summary className="min-h-[48px] flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-semibold text-slate-900 dark:text-slate-50">
                    <span>{tableData.title} ({tableData.rows.length})</span>
                    <ChevronDown className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="pt-3 space-y-2.5 border-t border-slate-100 dark:border-slate-800 mt-2">
                    {tableData.rows.map((row) => {
                      const rowStatus = getAttendanceStatus(row.percentage);
                      return (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {row.label}
                            </p>
                            <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                              {row.attended} / {row.conducted} present
                            </p>
                          </div>
                          <span className={`font-bold tabular-nums shrink-0 ${rowStatus.textClass}`}>
                            {row.percentage}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </details>
              </ScrollReveal>
            )}

            {/* Mobile-only: Monthly & Daily details as stacked rows in collapsible sections */}
            {record.monthly && record.monthly.length > 0 && (
              <details className="md:hidden group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <summary className="min-h-[48px] flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-semibold text-slate-900 dark:text-slate-50">
                  <span>Monthly Details ({record.monthly.length})</span>
                  <ChevronDown className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="pt-3 space-y-2.5 border-t border-slate-100 dark:border-slate-800 mt-2">
                  {record.monthly.map((m) => {
                    const mStatus = getAttendanceStatus(m.percentage);
                    const abs =
                      typeof m.absentDays === 'number'
                        ? m.absentDays
                        : Math.max(0, m.workingDays - m.attendedDays);
                    return (
                      <div
                        key={m.month}
                        className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {m.month}
                          </p>
                          <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                            {m.attendedDays} present • {abs} absent • {m.workingDays} working
                          </p>
                        </div>
                        <span className={`font-bold tabular-nums shrink-0 ${mStatus.textClass}`}>
                          {m.percentage}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}

            {record.daily && record.daily.length > 0 && (
              <details className="md:hidden group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <summary className="min-h-[48px] flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-semibold text-slate-900 dark:text-slate-50">
                  <span>Daily Details ({record.daily.length})</span>
                  <ChevronDown className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="pt-3 space-y-2 border-t border-slate-100 dark:border-slate-800 mt-2 max-h-80 overflow-y-auto">
                  {[...record.daily]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((d) => (
                      <div
                        key={d.date}
                        className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-sm"
                      >
                        <span className="font-mono text-slate-800 dark:text-slate-200">
                          {d.date} ({d.day})
                        </span>
                        <span
                          className={`font-semibold ${
                            d.status === 'Present'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : d.status === 'Absent'
                                ? 'text-rose-600 dark:text-rose-400'
                                : d.status === 'Error'
                                  ? 'text-purple-600 dark:text-purple-400'
                                  : d.status === 'Half Day'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {d.status}
                        </span>
                      </div>
                    ))}
                </div>
              </details>
            )}

            {/* Mobile-only: What-If Estimator at the bottom, collapsed */}
            <details className="md:hidden group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <summary className="min-h-[48px] flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-semibold text-slate-900 dark:text-slate-50">
                <span>What-If Estimator</span>
                <ChevronDown className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <BunkPlanner record={record} />
              </div>
            </details>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
