'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Award,
  CheckSquare,
  Bell,
  BookOpen,
  AlertCircle,
  FileSpreadsheet,
  Clock,
  CalendarDays,
  FolderLock,
  Settings,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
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
  category: string;
  source_name: string;
  source_url: string;
  published_at: string;
  data_source: DataSourceType;
}

interface PublicExam {
  id: string;
  title: string;
  subject_name: string;
  exam_date: string;
  exam_time: string;
  data_source: DataSourceType;
}

const PRIMARY_SERVICES = [
  {
    href: '/results',
    icon: Award,
    title: 'Examination Results',
    desc: 'Check SBTET results, SGPA, percentage, and backlogs.',
  },
  {
    href: '/attendance',
    icon: CheckSquare,
    title: 'Attendance',
    desc: 'Track subject attendance and calculate shortage targets.',
  },
  {
    href: '/notifications',
    icon: Bell,
    title: 'Notifications',
    desc: 'Latest SBTET circulars, fee dates, and exam notices.',
  },
  {
    href: '/materials',
    icon: BookOpen,
    title: 'Study Materials',
    desc: 'Syllabus, notes, and question papers by branch & semester.',
  },
];

const MORE_SERVICES = [
  { href: '/backlogs', label: 'Backlog Tracker', icon: AlertCircle },
  { href: '/examinations', label: 'Hall Tickets', icon: FileSpreadsheet },
  { href: '/timetable', label: 'Exam Timetable', icon: Clock },
  { href: '/calendar', label: 'Academic Calendar', icon: CalendarDays },
  { href: '/documents', label: 'Document Locker', icon: FolderLock },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function HomePage() {
  const [prefs, setPrefs] = useState<LocalStudentPrefs>(DEFAULT_PREFS);
  const [attendance, setAttendance] = useState<LocalAttendanceItem[]>([]);
  const [results, setResults] = useState<LocalSbtetResult[]>([]);
  const [notifications, setNotifications] = useState<PublicNotif[]>([]);
  const [exams, setExams] = useState<PublicExam[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  useEffect(() => {
    setPrefs(localStore.getPrefs());
    setAttendance(localStore.getAttendance());
    setResults(localStore.getResults());

    const supabase = createClient();
    Promise.all([
      supabase
        .from('notifications')
        .select('id, title, category, source_name, source_url, published_at, data_source')
        .neq('category', 'POLYCET Counselling')
        .order('published_at', { ascending: false })
        .limit(4),
      supabase
        .from('examinations')
        .select('id, title, subject_name, exam_date, exam_time, data_source')
        .gte('exam_date', new Date().toISOString().slice(0, 10))
        .order('exam_date', { ascending: true })
        .limit(3),
    ]).then(([notifRes, examRes]) => {
      setNotifications((notifRes.data as PublicNotif[]) || []);
      setExams((examRes.data as PublicExam[]) || []);
      setLoadingPublic(false);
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
      <div className="space-y-7">
        {/* Welcome Header */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" />
                No Login Required • Telangana Polytechnic Companion
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white pt-1">
                {prefs.studentName
                  ? `Welcome back, ${prefs.studentName}`
                  : 'Welcome to POLYCONNECT TG'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {prefs.collegeName
                  ? `${prefs.collegeName} • ${prefs.branchCode} • Semester ${prefs.semester} (${prefs.regulation})`
                  : 'Access SBTET results, attendance, notifications, and study materials in seconds.'}
              </p>
            </div>
            <Link
              href="/settings"
              className="self-start sm:self-auto rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {prefs.collegeName ? 'Edit Device Profile' : 'Set Branch & College'}
            </Link>
          </div>

          {/* Real Student Summary (Only displays entered/saved data, otherwise clean empty state) */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 px-4 py-3 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500">Your Attendance</p>
              {totalConducted > 0 ? (
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  {attMetrics.percentage}%{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({attMetrics.attended}/{attMetrics.conducted})
                  </span>
                </p>
              ) : (
                <Link href="/attendance" className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline">
                  No attendance added yet →
                </Link>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 px-4 py-3 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500">Latest Saved Result</p>
              {latestResult ? (
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  {latestResult.percentage}%{' '}
                  <span className="text-xs font-normal text-slate-500">
                    (Sem {latestResult.semester} • {latestResult.regulation})
                  </span>
                </p>
              ) : (
                <Link href="/results" className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline">
                  Check or enter SBTET result →
                </Link>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 px-4 py-3 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500">Pending Backlogs</p>
              {results.length > 0 ? (
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  {totalBacklogs}
                </p>
              ) : (
                <Link href="/backlogs" className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline">
                  No results saved yet →
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 4 Primary Academic Service Cards */}
        <section>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Primary Academic Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PRIMARY_SERVICES.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all shadow-2xs"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {card.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Latest Verified Notifications & Upcoming Exams */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Latest SBTET Notifications
              </h2>
              <Link href="/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
                View all →
              </Link>
            </div>

            {loadingPublic ? (
              <p className="text-xs text-slate-500 py-4">Loading circulars...</p>
            ) : notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No verified announcements available right now. Check the official SBTET portal.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {n.title}
                        </span>
                        <DataSourceBadge source={n.data_source} />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {n.category} • {n.source_name} • {formatDate(n.published_at)}
                      </p>
                    </div>
                    <a
                      href={n.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Upcoming Examinations
                </h2>
                <Link href="/examinations" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Details →
                </Link>
              </div>
              {exams.length === 0 ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 text-xs text-slate-500 space-y-2">
                  <p>No upcoming examination dates listed yet.</p>
                  <Link href="/timetable" className="inline-block font-semibold text-indigo-600 hover:underline">
                    Add your exam timetable →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {exams.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">{ex.title}</p>
                      <p className="text-slate-500 mt-0.5">
                        {formatDate(ex.exam_date)} • {ex.exam_time}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <a
              href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-3 py-2.5 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-950"
            >
              Official SBTET Student Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </section>
        </div>

        {/* Compact More Academic Services */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              More Academic Services
            </h2>
            <Link href="/more" className="text-xs font-semibold text-indigo-600 hover:underline">
              Open More →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {MORE_SERVICES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors"
                >
                  <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Independent Companion Footer Notice */}
        <footer className="border-t border-slate-200 dark:border-slate-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              POLYCONNECT TG is an independent academic companion, not an official SBTET Telangana
              or government portal.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-indigo-600">Privacy</Link>
            <Link href="/terms" className="hover:text-indigo-600">Terms</Link>
            <Link href="/settings" className="hover:text-indigo-600">Clear Local Data</Link>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
