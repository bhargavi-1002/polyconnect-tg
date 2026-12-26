'use client';

import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  predictFutureAttendance,
  type FuturePredictionResult,
} from '@/lib/calculations/attendance';

export function FutureAttendancePredictor({
  initialCompleted,
  initialAttended,
  defaultThreshold = 75,
  onPredicted,
}: {
  initialCompleted?: number;
  initialAttended?: number;
  defaultThreshold?: number;
  onPredicted?: (result: FuturePredictionResult | null) => void;
}) {
  const [completed, setCompleted] = useState(
    initialCompleted !== undefined ? String(initialCompleted) : ''
  );
  const [attended, setAttended] = useState(
    initialAttended !== undefined ? String(initialAttended) : ''
  );
  const [remaining, setRemaining] = useState('');
  const [threshold, setThreshold] = useState(String(defaultThreshold));
  const [result, setResult] = useState<FuturePredictionResult | null>(null);

  useEffect(() => {
    if (initialCompleted !== undefined) setCompleted(String(initialCompleted));
    if (initialAttended !== undefined) setAttended(String(initialAttended));
  }, [initialCompleted, initialAttended]);

  function handlePredict(e: React.FormEvent) {
    e.preventDefault();
    const res = predictFutureAttendance({
      completedDays: Number(completed),
      attendedDays: Number(attended),
      remainingDays: Number(remaining),
      thresholdPct: Number(threshold) || 75,
    });
    setResult(res);
    onPredicted?.(res.valid ? res : null);
  }

  return (
    <section
      id="predictor"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs space-y-5"
    >
      <div>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base sm:text-lg font-bold">Future Attendance Predictor</h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Plan your remaining instructional days against the expected semester total.
        </p>
      </div>

      <form onSubmit={handlePredict} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="pred-comp" className="block text-xs font-medium mb-1">
              Days Already Conducted
            </label>
            <input
              id="pred-comp"
              type="number"
              min={0}
              required
              inputMode="numeric"
              value={completed}
              onChange={(e) => setCompleted(e.target.value)}
              placeholder="e.g., 60"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pred-att" className="block text-xs font-medium mb-1">
              Days Already Attended
            </label>
            <input
              id="pred-att"
              type="number"
              min={0}
              required
              inputMode="numeric"
              value={attended}
              onChange={(e) => setAttended(e.target.value)}
              placeholder="e.g., 40"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pred-rem" className="block text-xs font-medium mb-1">
              Expected Remaining Days
            </label>
            <input
              id="pred-rem"
              type="number"
              min={0}
              required
              inputMode="numeric"
              value={remaining}
              onChange={(e) => setRemaining(e.target.value)}
              placeholder="e.g., 30"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pred-thresh" className="block text-xs font-medium mb-1">
              Normal Threshold (%)
            </label>
            <input
              id="pred-thresh"
              type="number"
              min={1}
              max={100}
              required
              inputMode="numeric"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 transition-colors"
        >
          Predict Future Attendance
        </button>
      </form>

      {result && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs space-y-2">
          {!result.valid ? (
            <p className="text-rose-600 font-medium">{result.error}</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-4 font-semibold text-slate-900 dark:text-white">
                <span>Final Expected Days: {result.finalTotalDays}</span>
                <span>Required Future Attendance: {result.requiredFutureAttended} day(s)</span>
                <span>Max Future Absences: {result.maxFutureAbsences} day(s)</span>
              </div>
              <p
                className={
                  result.isAchievable
                    ? 'text-slate-700 dark:text-slate-300'
                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                }
              >
                {result.summaryText}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
