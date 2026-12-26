import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { AttendanceRuleGuide } from '@/components/AttendanceRuleGuide';

export default function RulesPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Understand Your Attendance Rules
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              SBTET Telangana Polytechnic attendance thresholds, condonation, detention, and
              biometric tracking explained.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Calculator
          </Link>
        </div>

        <AttendanceRuleGuide />
      </div>
    </AppShell>
  );
}
