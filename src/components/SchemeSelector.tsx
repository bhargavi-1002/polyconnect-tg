'use client';

import { SBTET_SCHEME_RULES, type SbtetSchemeId } from '@/lib/calculations/attendance';

export function SchemeSelector({
  schemeId,
  onSchemeChange,
  semester,
  onSemesterChange,
  session,
  onSessionChange,
}: {
  schemeId: SbtetSchemeId;
  onSchemeChange: (id: SbtetSchemeId) => void;
  semester: string;
  onSemesterChange: (sem: string) => void;
  session: string;
  onSessionChange: (ses: string) => void;
}) {
  const rule = SBTET_SCHEME_RULES[schemeId];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="scheme-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Applicable Scheme
          </label>
          <select
            id="scheme-select"
            value={schemeId}
            onChange={(e) => onSchemeChange(e.target.value as SbtetSchemeId)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          >
            {Object.values(SBTET_SCHEME_RULES).map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="semester-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Semester / Academic Year
          </label>
          <select
            id="semester-select"
            value={semester}
            onChange={(e) => onSemesterChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          >
            {[
              'Semester 1',
              'Semester 2',
              'Semester 3',
              'Semester 4',
              'Semester 5',
              'Semester 6',
              'Annual Academic Year',
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="session-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Academic Session
          </label>
          <input
            id="session-input"
            type="text"
            value={session}
            onChange={(e) => onSessionChange(e.target.value)}
            placeholder="e.g., 2026-27"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium"
          />
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        {rule.academicApplicability} • Effective: {rule.effectivePeriod} • Verified:{' '}
        {rule.lastVerifiedDate}
      </p>
    </div>
  );
}
