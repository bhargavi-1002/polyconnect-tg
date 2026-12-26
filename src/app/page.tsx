import Link from 'next/link';
import {
  Award,
  CheckSquare,
  Clock,
  BookOpen,
  FileSpreadsheet,
  BadgeCheck,
  Bell,
  ArrowUpRight,
  Cpu,
  ShieldCheck,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

const SERVICES = [
  {
    title: 'Results',
    desc: 'Check official SBTET diploma regular and supplementary semester results.',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
    icon: Award,
  },
  {
    title: 'Attendance',
    desc: 'View your biometric attendance status and Total Attended Days (TAD).',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentAttendance',
    icon: CheckSquare,
  },
  {
    title: 'Timetable',
    desc: 'Access official SBTET examination and academic schedules.',
    href: 'https://sbtet.telangana.gov.in/',
    icon: Clock,
  },
  {
    title: 'Syllabus',
    desc: 'Find C-24, C-21, and C-18 diploma curriculum and subject schemes.',
    href: 'https://sbtet.telangana.gov.in/',
    icon: BookOpen,
  },
  {
    title: 'Hall Tickets',
    desc: 'Download official SBTET semester examination hall tickets.',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
    icon: FileSpreadsheet,
  },
  {
    title: 'Certificates',
    desc: 'Apply for bonafide, migration, transcripts, and duplicate memos.',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
    icon: BadgeCheck,
  },
];

const NOTIFICATIONS = [
  {
    title: 'SBTET Official Examination & Academic Circulars',
    source: 'sbtet.telangana.gov.in',
    href: 'https://sbtet.telangana.gov.in/',
  },
  {
    title: 'Student Portal — Results, Hall Tickets & Fee Payment',
    source: 'SBTET Student Portal',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
  },
  {
    title: 'Biometric Student Attendance Lookup (PIN)',
    source: 'SBTET Attendance Portal',
    href: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentAttendance',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#070b14]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white block leading-tight">
                SBTET Connect
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                Telangana Diploma Companion
              </span>
            </div>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Clean Hero */}
        <section className="text-center max-w-xl mx-auto space-y-2.5">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Essential SBTET Services.{' '}
            <span className="text-indigo-600 dark:text-indigo-400">One Click Away.</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Quickly open official SBTET Telangana portals without navigating complex menus.
          </p>
        </section>

        {/* 6 Large Service Cards */}
        <section aria-label="SBTET Services">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <a
                  key={service.title}
                  href={service.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-indigo-400 dark:hover:border-indigo-600 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-11 w-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {service.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {service.desc}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    Open Official Portal →
                  </span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Small Latest Notifications Section */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Latest Notifications
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {NOTIFICATIONS.map((item) => (
              <a
                key={item.title}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{item.source}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-center sm:text-left">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              SBTET Connect is an independent companion linking to official SBTET Telangana portals.
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <a
              href="https://sbtet.telangana.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-600"
            >
              sbtet.telangana.gov.in
            </a>
            <Link href="/privacy" className="hover:text-indigo-600">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-indigo-600">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
