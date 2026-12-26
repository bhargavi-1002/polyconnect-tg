'use client';

import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import {
  calculateCurrentAttendance,
  type CurrentAttendanceAnalysis,
  type SbtetSchemeId,
} from '@/lib/calculations/attendance';
import { validateAttendanceInputs } from '@/lib/calculations/input-validator';
import { SchemeSelector } from './SchemeSelector';
import { AttendanceResult } from './AttendanceResult';

export interface CalculatorSnapshot {
  schemeId: SbtetSchemeId;
  semester: string;
  session: string;
  attendedDays: number;
  conductedDays: number;
  analysis: CurrentAttendanceAnalysis;
}

export function AttendanceCalculator({
  onCalculated,
}: {
  onCalculated?: (snapshot: CalculatorSnapshot | null) => void;
}) {
  const [schemeId, setSchemeId] = useState<SbtetSchemeId>('C-24');
  const [semester, setSemester] = useState('Semester 1');
  const [session, setSession] = useState('2026-27');
  const [conductedInput, setConductedInput] = useState('');
  const [attendedInput, setAttendedInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<CurrentAttendanceAnalysis | null>(null);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const check = validateAttendanceInputs(attendedInput, conductedInput);
    if (!check.valid) {
      setError(check.error || 'Invalid attendance input.');
      setAnalysis(null);
      onCalculated?.(null);
      return;
    }

    setError(null);
    const result = calculateCurrentAttendance({
      attendedDays: check.attended,
      conductedDays: check.conducted,
      schemeId,
    });
    setAnalysis(result);
    onCalculated?.({
      schemeId,
      semester,
      session,
      attendedDays: check.attended,
      conductedDays: check.conducted,
      analysis: result,
    });
  }

  function handleReset() {
    setConductedInput('');
    setAttendedInput('');
    setError(null);
    setAnalysis(null);
    onCalculated?.(null);
  }

  return (
    <section
      id="calculator"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs"
    >
      <div className="flex items-center gap-2 mb-5">
        <Calculator className="h-5 w-5 text-indigo-600" />
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          SBTET Attendance Calculator
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleCalculate} className="lg:col-span-7 space-y-5">
          <SchemeSelector
            schemeId={schemeId}
            onSchemeChange={setSchemeId}
            semester={semester}
            onSemesterChange={setSemester}
            session={session}
            onSessionChange={setSession}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="calc-conducted"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Total Instructional Days Conducted
              </label>
              <input
                id="calc-conducted"
                type="number"
                min={1}
                inputMode="numeric"
                value={conductedInput}
                onChange={(e) => setConductedInput(e.target.value)}
                placeholder="e.g., 80"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="calc-attended"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Total Days Attended
              </label>
              <input
                id="calc-attended"
                type="number"
                min={0}
                inputMode="numeric"
                value={attendedInput}
                onChange={(e) => setAttendedInput(e.target.value)}
                placeholder="e.g., 60"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="flex-1 sm:flex-none rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-6 py-2.5 transition-colors"
            >
              Calculate
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold px-4 py-2.5 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        </form>

        <div className="lg:col-span-5">
          {analysis ? (
            <AttendanceResult analysis={analysis} semester={semester} session={session} />
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-6 text-center space-y-2">
              <p className="text-3xl font-bold text-slate-300 dark:text-slate-700">—%</p>
              <p className="text-xs text-slate-500">
                Insufficient information to determine eligibility. Enter days conducted and attended,
                then click Calculate.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
