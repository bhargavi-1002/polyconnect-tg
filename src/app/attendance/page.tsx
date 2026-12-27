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
  RefreshCw,
  Download,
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
import { AttendanceHeatmap } from '@/components/AttendanceHeatmap';
import { ConfettiBurst } from '@/components/ConfettiBurst';
import type { AttendanceLookupResponse } from '@/app/api/attendance/lookup/route';
import { calculateAttendanceEstimate } from '@/lib/attendance/calculator';
import { ATTENDANCE_THRESHOLDS, getAttendanceStatus } from '@/lib/attendance/config';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
  SBTET_PIN_REGEX,
} from '@/lib/attendance/pin';
import { getSummaryMonthlyNote } from '@/lib/attendance/sbtet';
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

  const summaryMonthlyNote = useMemo(() => {
    if (!record) return null;
    return getSummaryMonthlyNote(record);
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
        title: 'Subject-wise Report',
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
        title: 'Monthly Report',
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

        {/* PIN Screen Card */}
        <section className="rounded-[32px] bg-[#16161f] p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Check Your Attendance
            </h1>
            <p className="text-sm font-medium text-[#9a9ab0]">
              Enter your Polytechnic PIN (example: <code className="font-mono text-[#c8ff4d]">24001-CS-001</code>)
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <label htmlFor="poly-pin" className="sr-only">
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
                  className="w-full min-h-[56px] rounded-[20px] bg-[#0a0a0f] px-5 py-3.5 text-lg font-mono font-bold uppercase text-white placeholder:text-[#6e6e85] focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
                />
              </div>

              <div className={record ? 'md:static' : 'sticky bottom-[68px] z-20 md:static'}>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto inline-flex min-h-[56px] items-center justify-center gap-2 rounded-[20px] bg-[#c8ff4d] hover:opacity-90 active:scale-[0.98] disabled:opacity-60 text-[#0a0a0f] text-sm font-extrabold px-8 py-3.5 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                className="text-xs font-bold text-[#ff7a9c]"
              >
                {inlinePinError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-[#9a9ab0] min-h-[44px]">
                <input
                  type="checkbox"
                  checked={rememberPin}
                  onChange={(e) => handleRememberToggle(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#c8ff4d]"
                />
                <span>Remember my PIN on this device</span>
              </label>

              {hasSavedPin && (
                <button
                  type="button"
                  onClick={handleClearSavedPin}
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-bold text-[#ff7a9c] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear saved PIN
                </button>
              )}
            </div>

            <p className="flex items-center gap-2 text-xs font-medium text-[#9a9ab0]">
              <ShieldCheck className="h-4 w-4 text-[#c8ff4d] shrink-0" />
              <span>No login or SBTET password required. Responses are never cached.</span>
            </p>
          </form>

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-4 pt-2 animate-pulse" aria-label="Loading attendance">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="h-40 rounded-[28px] bg-[#222230]" />
                <div className="h-40 rounded-[28px] bg-[#222230]" />
                <div className="h-40 rounded-[28px] bg-[#222230]" />
              </div>
            </div>
          )}

          {/* Error States */}
          {networkError && !loading && (
            <div
              role="alert"
              className="rounded-[24px] bg-[#261620] p-5 text-xs sm:text-sm text-[#ff7a9c] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                {networkError.offline ? (
                  <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">
                    {networkError.offline ? 'You Are Offline' : 'Connection Error'}
                  </p>
                  <p className="mt-0.5 opacity-90">{networkError.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => runLookup(pin, true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[16px] bg-[#ff7a9c] text-[#0a0a0f] px-5 py-2 text-xs font-extrabold shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          )}

          {lookupResult && !loading && lookupResult.state === 'unauthorized' && (
            <div
              role="alert"
              className="rounded-[24px] bg-[#261620] p-5 text-xs sm:text-sm text-[#ff7a9c] flex items-start gap-2.5"
            >
              <Lock className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Access Not Authorized</p>
                <p className="mt-0.5 opacity-90">{lookupResult.message}</p>
              </div>
            </div>
          )}

          {lookupResult &&
            !loading &&
            (lookupResult.state === 'invalid_pin' ||
              lookupResult.state === 'invalid_response' ||
              lookupResult.state === 'server_error') && (
              <div
                role="alert"
                className="rounded-[24px] bg-[#261620] p-5 text-xs sm:text-sm text-[#ff7a9c] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      {lookupResult.state === 'invalid_pin'
                        ? 'Invalid Polytechnic PIN'
                        : 'Unable to Retrieve Attendance'}
                    </p>
                    <p className="mt-0.5 opacity-90">{lookupResult.message}</p>
                  </div>
                </div>
                {lookupResult.state !== 'invalid_pin' && (
                  <button
                    type="button"
                    onClick={() => runLookup(pin, true)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[16px] bg-[#ff7a9c] text-[#0a0a0f] px-5 py-2 text-xs font-extrabold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}

          {lookupResult &&
            !loading &&
            (lookupResult.state === 'not_found' ||
              lookupResult.state === 'source_unavailable') && (
              <div
                role="alert"
                className="rounded-[24px] bg-[#222018] p-5 text-xs sm:text-sm text-[#f5f5f7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-[#c8ff4d] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      {lookupResult.state === 'not_found'
                        ? 'Student Record Not Found'
                        : 'Attendance Source Unavailable'}
                    </p>
                    <p className="text-[#9a9ab0] leading-relaxed">{lookupResult.message}</p>
                  </div>
                </div>
                {lookupResult.state === 'source_unavailable' && (
                  <button
                    type="button"
                    onClick={() => runLookup(pin, true)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[16px] bg-[#c8ff4d] text-[#0a0a0f] px-5 py-2 text-xs font-extrabold shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Results Dashboard (Full-width multi-column grid on desktop) */}
        {record && statusMeta && !loading && (
          <div className="space-y-6" aria-live="polite">
            <ConfettiBurst
              active={record.overallPercentage >= ATTENDANCE_THRESHOLDS.safeMinPct}
            />

            {/* Top Grid: Solid Lime Hero (96px+) + Present/Absent Tiles + Info/Share */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Solid Lime Hero Block */}
              <section className="lg:col-span-6 rounded-[32px] bg-[#c8ff4d] text-[#0a0a0f] p-7 sm:p-9 flex flex-col justify-between space-y-6 animate-reveal">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                      {record.studentName || 'Polytechnic Student'}
                    </h2>
                    <p className="text-xs font-mono font-bold opacity-75 mt-0.5">
                      {record.pin}
                      {record.branchCode ? ` • ${record.branchCode}` : ''}
                      {record.semester ? ` • ${record.semester}` : ''}
                      {record.scheme ? ` (${record.scheme})` : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#0a0a0f] text-[#c8ff4d] px-3.5 py-1 text-xs font-extrabold shrink-0">
                    {statusMeta.label}
                  </span>
                </div>

                <div>
                  <p className="text-[88px] sm:text-[104px] font-extrabold leading-none tracking-tighter tabular-nums">
                    {record.overallPercentage}%
                  </p>
                  <p className="text-xs sm:text-sm font-bold opacity-80 mt-2">
                    {record.totalWorkingDays} total working days
                    {record.lastUpdated ? ` • Updated ${record.lastUpdated}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => runLookup(record.pin, true)}
                    disabled={loading}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[18px] bg-[#0a0a0f] text-white px-4 py-2 text-xs font-bold hover:opacity-90 active:scale-[0.98] transition-all"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={handleShareText}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[18px] bg-[#0a0a0f]/10 hover:bg-[#0a0a0f]/20 text-[#0a0a0f] px-4 py-2 text-xs font-bold transition-colors"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share Text
                  </button>
                  <button
                    type="button"
                    onClick={handleShareImage}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[18px] bg-[#0a0a0f]/10 hover:bg-[#0a0a0f]/20 text-[#0a0a0f] px-4 py-2 text-xs font-bold transition-colors"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Share Image
                  </button>
                </div>
              </section>

              {/* Right Column: Two Large Colour Tiles (Present + Absent) + Share PIN Toggle */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="rounded-[32px] bg-[#7c5cff] text-white p-7 flex flex-col justify-between min-h-[170px] animate-reveal">
                  <span className="text-sm font-bold opacity-90">Days Present</span>
                  <div>
                    <span className="text-5xl sm:text-6xl font-extrabold tabular-nums leading-none">
                      {record.attendedDays}
                    </span>
                    <p className="text-xs font-medium opacity-85 mt-2">
                      out of {record.totalWorkingDays} working days
                    </p>
                  </div>
                </div>

                <div className="rounded-[32px] bg-[#ff7a9c] text-[#0a0a0f] p-7 flex flex-col justify-between min-h-[170px] animate-reveal">
                  <span className="text-sm font-bold opacity-90">Days Absent</span>
                  <div>
                    <span className="text-5xl sm:text-6xl font-extrabold tabular-nums leading-none">
                      {missedDays}
                    </span>
                    <p className="text-xs font-bold opacity-80 mt-2">
                      {lastFetchedAt ? `Checked at ${lastFetchedAt}` : 'Recorded absences'}
                    </p>
                  </div>
                </div>

                <div className="sm:col-span-2 rounded-[28px] bg-[#16161f] p-5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setIncludePinInShare((v) => !v)}
                    className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold text-[#9a9ab0] hover:text-white"
                  >
                    {includePinInShare ? (
                      <>
                        <Eye className="h-4 w-4 text-[#c8ff4d]" /> PIN visible in share
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-4 w-4" /> PIN hidden in share (tap to include)
                      </>
                    )}
                  </button>
                  {shareFeedback && (
                    <span className="text-xs font-bold text-[#c8ff4d]">{shareFeedback}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Desktop 2-Column Grid: Monthly Report (Chunky Bars + Details) + Calendar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {tableData && (
                <section className="lg:col-span-6 rounded-[28px] bg-[#16161f] p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-white tracking-tight">
                      {tableData.title}
                    </h3>
                    <span className="text-xs font-bold text-[#c8ff4d] tabular-nums">
                      {tableData.weightedPercentage}% avg
                    </span>
                  </div>

                  {/* Discrepancy note if SBTET summary and date-wise log disagree */}
                  {summaryMonthlyNote && (
                    <p className="rounded-[18px] bg-[#222230] px-4 py-3 text-xs font-medium text-[#9a9ab0] leading-relaxed">
                      {summaryMonthlyNote}
                    </p>
                  )}

                  {/* Chunky Rounded Bars */}
                  <div className="space-y-4">
                    {tableData.rows.map((row) => {
                      const barWidth = Math.max(6, Math.min(100, row.percentage));
                      const barColor =
                        row.percentage >= 75
                          ? 'bg-[#c8ff4d]'
                          : row.percentage >= 65
                            ? 'bg-[#7c5cff]'
                            : 'bg-[#ff7a9c]';
                      return (
                        <div key={row.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-white">{row.label}</span>
                            <span className="tabular-nums text-[#9a9ab0]">
                              {row.attended}/{row.conducted} ({row.percentage}%)
                            </span>
                          </div>
                          <div className="h-6 w-full rounded-[14px] bg-[#0a0a0f] overflow-hidden p-1">
                            <div
                              className={`h-full rounded-[10px] transition-all duration-500 ${barColor}`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Details: Full Table + Download PDF */}
                  <details className="group rounded-[20px] bg-[#0a0a0f] p-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold text-white min-h-[36px]">
                      <span>Details</span>
                      <ChevronDown className="h-4 w-4 text-[#9a9ab0] transition-transform group-open:rotate-180" />
                    </summary>

                    <div className="mt-4 space-y-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="text-[#9a9ab0]">
                            <tr>
                              <th className="py-2 pr-3 font-bold">{tableData.colHeader}</th>
                              <th className="py-2 px-2 font-bold text-right">Conducted</th>
                              <th className="py-2 px-2 font-bold text-right">Present</th>
                              <th className="py-2 px-2 font-bold text-right">Absent</th>
                              <th className="py-2 pl-2 font-bold text-right">%</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#222230]">
                            {tableData.rows.map((row) => (
                              <tr key={row.key}>
                                <td className="py-2.5 pr-3 font-bold text-white">{row.label}</td>
                                <td className="py-2.5 px-2 text-right tabular-nums text-[#9a9ab0]">
                                  {row.conducted}
                                </td>
                                <td className="py-2.5 px-2 text-right tabular-nums text-[#c8ff4d]">
                                  {row.attended}
                                </td>
                                <td className="py-2.5 px-2 text-right tabular-nums text-[#ff7a9c]">
                                  {row.missed}
                                </td>
                                <td className="py-2.5 pl-2 text-right tabular-nums font-bold text-white">
                                  {row.percentage}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <button
                        type="button"
                        onClick={() => downloadAttendancePdf(record, insight)}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#7c5cff] hover:opacity-90 text-white text-xs font-extrabold px-4 py-2.5 transition-opacity"
                      >
                        <Download className="h-4 w-4" />
                        Download PDF Report
                      </button>
                    </div>
                  </details>
                </section>
              )}

              {record.daily && record.daily.length > 0 && (
                <div className={tableData ? 'lg:col-span-6' : 'lg:col-span-12'}>
                  <AttendanceHeatmap daily={record.daily} />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
