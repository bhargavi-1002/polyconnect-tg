'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Award,
  CheckSquare,
  AlertCircle,
  Bell,
  Compass,
  BookOpen,
  FileSpreadsheet,
  ArrowUpRight,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { AttendanceBarChart, SbtetTrendChart } from '@/components/charts';
import { createClient } from '@/lib/supabase/client';
import {
  DEFAULT_PREFS,
  localStore,
  type DataSourceType,
  type LocalAttendanceItem,
  type LocalSbtetResult,
  type LocalStudentPrefs,
} from '@/lib/local-store';
import { calculateAttendanceMetrics } from '@/lib/calculations/attendance';
import { formatDate } from '@/lib/utils';

interface PublicNotif {
  id: string;
  title: string;
  source_name: string;
  source_url: string;
  published_at: string;
  data_source: DataSourceType;
}

export default function DashboardPage() {
  const [prefs, setPrefs] = useState<LocalStudentPrefs>(DEFAULT_PREFS);
  const [attendance, setAttendance] = useState<LocalAttendanceItem[]>([]);
  const [results, setResults] = useState<LocalSbtetResult[]>([]);
  const [notifications, setNotifications] = useState<PublicNotif[]>([]);

  useEffect(() => {
    setPrefs(localStore.getPrefs());
    setAttendance(localStore.getAttendance());
    setResults(localStore.getResults());

    const supabase = createClient();
    supabase
      .from('notifications')
      .select('id, title, source_name, source_url, published_at, data_source')
      .order('published_at', { ascending: false })
      .limit(4)
      .then(({ data }) => {
        if (data) setNotifications(data as PublicNotif[]);
      });
  }, []);

  const totalConducted = attendance.reduce((s, a) => s + a.conducted, 0);
  const totalAttended = attendance.reduce((s, a) => s + a.attended, 0);
  const attMetrics = calculateAttendanceMetrics(
    totalConducted,
    totalAttended,
    prefs.targetAttendancePct || 75
  );

  const sortedResults = [...results].sort((a, b) => a.semester - b.semester);
  const latestResult = sortedResults.length > 0 ? sortedResults[sortedResults.length - 1] : null;
  const totalBacklogs = results.reduce((s, r) => s + r.backlogCount, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-100">
                {prefs.branchCode} • Semester {prefs.semester} • {prefs.regulation}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold">
                {prefs.studentName ? `Welcome, ${prefs.studentName}` : 'POLYCONNECT TG Dashboard'}
              </h1>
              <p className="mt-1 text-sm text-indigo-100">
                {prefs.collegeName || 'No-Login Mode Active — Instant access on this device'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/settings"
                className="rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold"
              >
                Set College &amp; Branch
              </Link>
              <Link
                href="/results"
                className="rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 px-3.5 py-2 text-xs font-semibold"
              >
                Check SBTET Results
              </Link>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/attendance"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Overall Attendance</span>
              <CheckSquare className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold">
              {totalConducted > 0 ? `${attMetrics.percentage}%` : 'No data yet'}
            </p>
            <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
              <span>{totalConducted > 0 ? attMetrics.status.toUpperCase() : 'Tap to track'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </Link>

          <Link
            href="/results"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Latest SBTET Result</span>
              <Award className="h-4 w-4 text-violet-600" />
            </div>
            <p className="mt-2 text-2xl font-bold">
              {latestResult ? `${latestResult.percentage}%` : 'Not added'}
            </p>
            <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
              <span>
                {latestResult
                  ? `Sem ${latestResult.semester} • ${latestResult.regulation}`
                  : 'Enter or lookup PIN'}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </Link>

          <Link
            href="/backlogs"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pending Backlogs</span>
              <AlertCircle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{totalBacklogs}</p>
            <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
              <span>Across saved semesters</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </Link>

          <Link
            href="/notifications"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>SBTET &amp; POLYCET Alerts</span>
              <Bell className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold">{notifications.length} Active</p>
            <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
              <span>Official circulars</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </Link>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold mb-3">Subject Attendance</h2>
            <AttendanceBarChart
              data={attendance.slice(0, 6).map((a) => ({
                subject: a.subjectCode || a.subjectName.slice(0, 8),
                percentage: a.conducted > 0 ? Number(((a.attended / a.conducted) * 100).toFixed(1)) : 0,
              }))}
            />
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold mb-3">Semester Percentage Trend</h2>
            <SbtetTrendChart
              data={sortedResults.map((r) => ({
                semester: `Sem ${r.semester}`,
                percentage: r.percentage,
              }))}
            />
          </div>
        </div>

        {/* Quick Links & Circulars */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold mb-3">Quick Access</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-medium">
              <Link href="/polycet" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Compass className="h-4 w-4 text-indigo-600" /> TG POLYCET
              </Link>
              <Link href="/materials" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                <BookOpen className="h-4 w-4 text-indigo-600" /> Materials
              </Link>
              <Link href="/examinations" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                <FileSpreadsheet className="h-4 w-4 text-indigo-600" /> Hall Tickets
              </Link>
              <Link href="/backlogs" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                <AlertCircle className="h-4 w-4 text-rose-500" /> Backlogs
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Latest SBTET &amp; POLYCET Circulars</h2>
              <Link href="/notifications" className="text-xs text-indigo-600 hover:underline">
                All Circulars →
              </Link>
            </div>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">{n.title}</span>
                    <DataSourceBadge source={n.data_source} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {n.source_name} • {formatDate(n.published_at)}
                  </p>
                </div>
                <a
                  href={n.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-indigo-600 hover:underline shrink-0"
                >
                  Official Portal ↗
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
