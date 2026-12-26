'use client';

import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { CurrentAttendanceAnalysis } from '@/lib/calculations/attendance';
import { AttendanceProgress } from './AttendanceProgress';
import { DataSourceBadge } from './data-source-badge';

export function AttendanceResult({
  analysis,
  semester,
  session,
}: {
  analysis: CurrentAttendanceAnalysis;
  semester: string;
  session: string;
}) {
  if (!analysis.valid) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
        <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
        <span>{analysis.error}</span>
      </div>
    );
  }

  const badgeStyles =
    analysis.status === 'normal_eligible'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : analysis.status === 'below_condonation'
        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
        : 'bg-amber-500/10 text-amber-700 dark:text-amber-300';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">
          {analysis.rule.id} • {semester} • {session}
        </span>
        <DataSourceBadge source="calculated_estimate" />
      </div>

      <AttendanceProgress
        percentage={analysis.percentage}
        status={analysis.status}
        condonationMinPct={analysis.rule.condonationMinPct}
        normalThresholdPct={analysis.rule.normalThresholdPct}
      />

      <div className="flex justify-center">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-center ${badgeStyles}`}
        >
          {analysis.status === 'normal_eligible' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          )}
          {analysis.statusLabel}
        </span>
      </div>

      <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
        {analysis.explanations.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      <p className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-indigo-500" />
        <span>
          This is a calculated estimate based on student-entered numbers, not an official SBTET
          eligibility certificate.
        </span>
      </p>
    </div>
  );
}
