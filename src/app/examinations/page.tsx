'use client';

import { FileSpreadsheet, ExternalLink, ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

export default function ExaminationsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-indigo-600" />
            SBTET Hall Tickets &amp; Examination Info
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official SBTET Telangana examination schedules, hall-ticket portals, supplementary, and
            revaluation instructions.
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-5 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2">
            <p>
              POLYCONNECT TG never generates fake hall tickets. Always download your official hall
              ticket directly from the SBTET Telangana Student Portal.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3.5 py-2 font-semibold"
              >
                SBTET Student Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://sbtet.telangana.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 font-semibold"
              >
                SBTET Official Website <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-bold">Hall Ticket Instructions</h2>
            <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <li>Verify your PIN, Name, Photo, and Subject Codes on the hall ticket.</li>
              <li>Ensure minimum 75% attendance (or approved condonation) before exam fee payment.</li>
              <li>Carry your college ID card along with the printed SBTET hall ticket.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-bold">Supplementary &amp; Revaluation</h2>
            <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <li>Track your pending subjects automatically in the Backlog Tracker.</li>
              <li>Apply for revaluation/photocopy within the official SBTET circular window.</li>
              <li>Pay exam fees only through authorized SBTET / college payment channels.</li>
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
