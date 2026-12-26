import Link from 'next/link';
import {
  AlertCircle,
  FileSpreadsheet,
  Clock,
  BookOpen,
  CalendarDays,
  FolderLock,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';

const ITEMS = [
  {
    href: '/backlogs',
    icon: AlertCircle,
    title: 'Backlog Tracker',
    desc: 'Track pending subjects from your saved SBTET results.',
  },
  {
    href: '/examinations',
    icon: FileSpreadsheet,
    title: 'Hall Tickets',
    desc: 'Official SBTET hall-ticket portal links and exam instructions.',
  },
  {
    href: '/timetable',
    icon: Clock,
    title: 'Examination Timetable',
    desc: 'Manage your semester exam dates and daily class schedule.',
  },
  {
    href: '/materials',
    icon: BookOpen,
    title: 'Study Materials',
    desc: 'Syllabus, notes, and question papers by branch and regulation.',
  },
  {
    href: '/calendar',
    icon: CalendarDays,
    title: 'Academic Calendar',
    desc: 'Upcoming examinations and official SBTET academic milestones.',
  },
  {
    href: '/documents',
    icon: FolderLock,
    title: 'Document Locker',
    desc: 'Optional encrypted cloud storage for marksheets and hall tickets.',
  },
  {
    href: '/settings',
    icon: Settings,
    title: 'Settings',
    desc: 'Set college/branch preferences, theme, or clear local data.',
  },
];

export default function MorePage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            More Academic Services
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Additional tools for Telangana Polytechnic students.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-400 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
