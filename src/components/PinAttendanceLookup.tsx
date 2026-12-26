'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Loader2,
  AlertTriangle,
  ExternalLink,
  Upload,
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  parseAttendanceCsv,
  type AttendanceFetchResult,
  type SubjectAttendanceRow,
} from '@/lib/integrations/sbtet-attendance';
import {
  calculateCurrentAttendance,
  type SbtetSchemeId,
} from '@/lib/calculations/attendance';
import { AttendanceResult } from './AttendanceResult';
import { DataSourceBadge } from './data-source-badge';
import type { CalculatorSnapshot } from './AttendanceCalculator';

const CONSENT_STORAGE_KEY = 'polyconnect_tg_saved_attendance_v1';

export function PinAttendanceLookup({
  onCalculated,
}: {
  onCalculated?: (snapshot: CalculatorSnapshot | null) => void;
}) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchResult, setFetchResult] = useState<AttendanceFetchResult | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const [schemeId, setSchemeId] = useState<SbtetSchemeId>('C-24');
  const [semester, setSemester] = useState('Semester 1');
  const [session, setSession] = useState('2026-27');
  const [subjects, setSubjects] = useState<SubjectAttendanceRow[]>([]);
  const [dataOrigin, setDataOrigin] = useState<'officially_verified' | 'calculated_estimate'>(
    'calculated_estimate'
  );

  // Explicit consent for local device storage (OFF by default)
  const [saveConsent, setSaveConsent] = useState(false);

  // Fallback manual/CSV state
  const [showImport, setShowImport] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subConducted, setSubConducted] = useState('');
  const [subAttended, setSubAttended] = useState('');
  const [rowError, setRowError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
          setSubjects(parsed.subjects);
          if (parsed.schemeId) setSchemeId(parsed.schemeId);
          setSaveConsent(true);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!saveConsent) {
      try {
        window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }
    if (subjects.length > 0) {
      try {
        window.localStorage.setItem(
          CONSENT_STORAGE_KEY,
          JSON.stringify({ schemeId, subjects })
        );
      } catch {
        // ignore
      }
    }
  }, [saveConsent, subjects, schemeId]);

  const totals = useMemo(() => {
    const conducted = subjects.reduce((s, r) => s + r.conducted, 0);
    const attended = subjects.reduce((s, r) => s + r.attended, 0);
    return { conducted, attended };
  }, [subjects]);

  const overallAnalysis = useMemo(() => {
    if (totals.conducted === 0) return null;
    return calculateCurrentAttendance({
      attendedDays: totals.attended,
      conductedDays: totals.conducted,
      schemeId,
    });
  }, [totals, schemeId]);

  useEffect(() => {
    if (!overallAnalysis || !overallAnalysis.valid) {
      onCalculated?.(null);
      return;
    }
    onCalculated?.({
      schemeId,
      semester,
      session,
      attendedDays: totals.attended,
      conductedDays: totals.conducted,
      analysis: overallAnalysis,
    });
  }, [overallAnalysis, schemeId, semester, session, totals, onCalculated]);

  async function handleFetch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setNetworkError(null);
    setFetchResult(null);

    try {
      const res = await fetch('/api/attendance/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data: AttendanceFetchResult = await res.json();
      setFetchResult(data);

      if (data.pinMetadata?.inferredScheme) {
        setSchemeId(data.pinMetadata.inferredScheme);
      }

      if (data.status === 'success' && data.subjects) {
        setSubjects(data.subjects);
        setDataOrigin('officially_verified');
        if (data.studentInfo) {
          setSemester(data.studentInfo.semester || semester);
          setSession(data.studentInfo.academicPeriod || session);
        }
      } else if (data.status === 'integration_unavailable') {
        setShowImport(true);
      }
    } catch {
      setNetworkError(
        'Connection error while contacting the attendance service. Please check your network and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseAttendanceCsv(text);
      if (parsed.error) {
        setCsvError(parsed.error);
        return;
      }
      setSubjects(parsed.rows);
      setDataOrigin('calculated_estimate');
    };
    reader.readAsText(file);
  }

  function handleAddSubjectRow(e: React.FormEvent) {
    e.preventDefault();
    const conducted = Number(subConducted);
    const attended = Number(subAttended);
    if (!Number.isFinite(conducted) || !Number.isFinite(attended) || conducted <= 0 || attended < 0) {
      setRowError('Conducted classes must be > 0 and attended must be >= 0.');
      return;
    }
    if (attended > conducted) {
      setRowError('Attended classes cannot exceed conducted classes.');
      return;
    }
    setRowError(null);
    const pct = Number(((attended / conducted) * 100).toFixed(2));
    const newRow: SubjectAttendanceRow = {
      subjectCode: subCode.trim().toUpperCase(),
      subjectName: subName.trim(),
      conducted,
      attended,
      absences: conducted - attended,
      percentage: pct,
      status:
        pct >= 75
          ? 'Normal (>=75%)'
          : pct >= 65
            ? 'Condonation (65-74.9%)'
            : 'Detained (<65%)',
    };
    setSubjects((prev) => [...prev, newRow]);
    setDataOrigin('calculated_estimate');
    setSubCode('');
    setSubName('');
    setSubConducted('');
    setSubAttended('');
  }

  function handleClearAll() {
    setPin('');
    setFetchResult(null);
    setNetworkError(null);
    setSubjects([]);
    setCsvError(null);
    setRowError(null);
    setSaveConsent(false);
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // ignore
    }
    onCalculated?.(null);
  }

  return (
    <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            PIN-Based Student Attendance Lookup
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter your SBTET Polytechnic PIN (format: DDCCC-BBB-RRR). Your PIN is never stored in
            URLs or logs.
          </p>
        </div>
        {(subjects.length > 0 || fetchResult) && (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Data
          </button>
        )}
      </div>

      {/* PIN Lookup Form */}
      <form onSubmit={handleFetch} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Enter Polytechnic PIN (e.g., 24001-CS-001)"
          aria-label="Polytechnic PIN"
          autoComplete="off"
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 transition-colors"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Fetch Attendance
        </button>
      </form>

      {/* States: Connection Error / Invalid PIN / Integration Unavailable */}
      {networkError && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-700 dark:text-rose-300">
          {networkError}
        </div>
      )}

      {fetchResult && fetchResult.status === 'invalid_pin' && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-700 dark:text-rose-300">
          {fetchResult.message}
        </div>
      )}

      {fetchResult && fetchResult.status === 'integration_unavailable' && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white">
                Direct Automated SBTET Retrieval Unavailable
              </p>
              <p className="text-slate-700 dark:text-slate-300">{fetchResult.message}</p>
              {fetchResult.pinMetadata && (
                <p className="text-slate-600 dark:text-slate-400">
                  Detected from PIN: College Code{' '}
                  <strong>{fetchResult.pinMetadata.collegeCode}</strong> • Branch{' '}
                  <strong>{fetchResult.pinMetadata.branchCode}</strong> • Inferred Scheme{' '}
                  <strong>{fetchResult.pinMetadata.inferredScheme}</strong>
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href={fetchResult.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 font-semibold"
            >
              Open Official SBTET Attendance Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={fetchResult.altPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 font-semibold"
            >
              SBTET Exam Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Fallback Import / Subject Table Builder */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            {showImport
              ? 'Hide Import / Manual Attendance Table Fallback'
              : 'Import CSV or Enter College Attendance Table Manually →'}
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={saveConsent}
              onChange={(e) => setSaveConsent(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Save attendance locally on this device
          </label>
        </div>

        {showImport && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Option A: Import Subject Attendance CSV
                </p>
                <p className="text-[11px] text-slate-500">
                  Columns: SubjectCode, SubjectName, Conducted, Attended
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" /> Choose CSV File
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="sr-only" />
              </label>
            </div>
            {csvError && <p className="text-xs text-rose-600">{csvError}</p>}

            <form onSubmit={handleAddSubjectRow} className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Option B: Add Subject Row from Your Official Portal
              </p>
              {rowError && <p className="text-xs text-rose-600">{rowError}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Code (CS-301)"
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Subject Name"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Conducted"
                  value={subConducted}
                  onChange={(e) => setSubConducted(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Attended"
                  value={subAttended}
                  onChange={(e) => setSubAttended(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Original College-Style Attendance Table + Overall Summary */}
      {subjects.length > 0 && overallAnalysis && (
        <div className="space-y-6 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Subject-wise Attendance Record
              </h3>
              <DataSourceBadge source={dataOrigin} />
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 print:hidden"
            >
              <Printer className="h-3.5 w-3.5" /> Print Table
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-3 px-3">Subject Code</th>
                  <th className="py-3 px-3">Subject Name</th>
                  <th className="py-3 px-3">Conducted</th>
                  <th className="py-3 px-3">Attended</th>
                  <th className="py-3 px-3">Absences</th>
                  <th className="py-3 px-3">Attendance %</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subjects.map((row, idx) => (
                  <tr key={`${row.subjectCode}-${idx}`}>
                    <td className="py-2.5 px-3 font-mono font-semibold">{row.subjectCode}</td>
                    <td className="py-2.5 px-3 font-medium">{row.subjectName}</td>
                    <td className="py-2.5 px-3">{row.conducted}</td>
                    <td className="py-2.5 px-3">{row.attended}</td>
                    <td className="py-2.5 px-3">{row.absences}</td>
                    <td className="py-2.5 px-3 font-bold">{row.percentage}%</td>
                    <td className="py-2.5 px-3">{row.status}</td>
                    <td className="py-2.5 px-3 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => setSubjects((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove row"
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AttendanceResult analysis={overallAnalysis} semester={semester} session={session} />
        </div>
      )}
    </section>
  );
}
