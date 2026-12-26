'use client';

import { BookOpenCheck, ExternalLink } from 'lucide-react';
import { SBTET_SCHEME_RULES } from '@/lib/calculations/attendance';
import { DataSourceBadge } from './data-source-badge';

export function AttendanceRuleGuide() {
  return (
    <section
      id="rules"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base sm:text-lg font-bold">Understand Your Attendance Rules</h2>
        </div>
        <DataSourceBadge source="public_information" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
        <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
          <h3 className="font-bold text-slate-900 dark:text-white">
            1. What is Instructional Attendance &amp; Biometric Tracking?
          </h3>
          <p>
            SBTET Telangana measures attendance using Total Attended Days (TAD) out of total
            instructional working days. Affiliated colleges use Biometric / Facial Recognition
            Systems (FRS)—only valid system punches count toward TAD.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
          <h3 className="font-bold text-slate-900 dark:text-white">
            2. Normal Minimum Attendance Requirement (75%)
          </h3>
          <p>
            Students with 75% or above meet the normal attendance threshold for regular
            semester-end examinations and standard exam fee payment.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
          <h3 className="font-bold text-slate-900 dark:text-white">
            3. What is Condonation (65% to Below 75%)?
          </h3>
          <p>
            If attendance is between 65% and 74.99%, shortage may be considered for condonation on
            valid medical grounds with certified documentation, condonation fee, and
            Principal/SBTET approval. Condonation is never automatic.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1.5">
          <h3 className="font-bold text-slate-900 dark:text-white">
            4. What Does Detention Mean (Below 65%)?
          </h3>
          <p>
            Students below 65% fall in the detained category under standard SBTET norms—they are
            not permitted to register for regular exams or receive hall tickets for that semester.
          </p>
        </div>
      </div>

      {/* Scheme Applicability Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-t border-slate-100 dark:border-slate-800">
          <thead className="text-slate-500 border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="py-2.5 pr-3">Scheme</th>
              <th className="py-2.5 pr-3">Effective Period</th>
              <th className="py-2.5 pr-3">Normal</th>
              <th className="py-2.5 pr-3">Condonation</th>
              <th className="py-2.5">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {Object.values(SBTET_SCHEME_RULES).map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-3 font-semibold">{r.label}</td>
                <td className="py-2.5 pr-3">{r.effectivePeriod}</td>
                <td className="py-2.5 pr-3">{r.normalThresholdPct}%</td>
                <td className="py-2.5 pr-3">
                  {r.condonationMinPct !== null ? `${r.condonationMinPct}%` : 'Verify locally'}
                </td>
                <td className="py-2.5">
                  <a
                    href={r.officialSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                  >
                    SBTET <ExternalLink className="h-3 w-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
