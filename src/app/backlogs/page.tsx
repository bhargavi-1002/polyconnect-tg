'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { localStore, type LocalSbtetResult } from '@/lib/local-store';

export default function BacklogsPage() {
  const [results, setResults] = useState<LocalSbtetResult[]>([]);

  useEffect(() => {
    setResults(localStore.getResults());
  }, []);

  const backlogs = results.flatMap((r) =>
    r.subjects
      .filter((s) => s.status !== 'PASS')
      .map((s) => ({
        semester: r.semester,
        regulation: r.regulation,
        ...s,
      }))
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <AlertCircle className="h-6 w-6 text-rose-500" />
              Backlog Tracker
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Automatically tracks pending subjects from your saved SBTET semester results.
            </p>
          </div>
          <a
            href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3.5 py-2 text-xs font-semibold"
          >
            SBTET Supplementary Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {backlogs.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
              Zero Pending Backlogs
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
              No failed or absent subjects found in your saved SBTET results.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {backlogs.map((b, idx) => (
              <div
                key={`${b.subjectCode}-${idx}`}
                className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold">
                    {b.subjectCode} — {b.subjectName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Semester {b.semester} ({b.regulation}) • Marks: {b.totalMarks} / {b.maxMarks}
                  </p>
                </div>
                <span className="rounded-full bg-rose-500/10 text-rose-600 px-3 py-1 text-xs font-semibold">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
