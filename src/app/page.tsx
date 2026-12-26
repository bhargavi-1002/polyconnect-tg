import { ArrowUpRight, Bell, Info } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ServiceSearch } from '@/components/ServiceSearch';
import { ServiceCardGrid } from '@/components/ServiceCardGrid';
import { OFFICIAL_SBTET_URLS } from '@/lib/sbtet-services';

const OFFICIAL_NOTICES = [
  {
    title: 'SBTET Telangana Examination & Academic Circulars',
    source: 'sbtet.telangana.gov.in',
    url: OFFICIAL_SBTET_URLS.home,
  },
  {
    title: 'Student Portal — Results, Hall Tickets & Certificates',
    source: 'SBTET Student Portal',
    url: OFFICIAL_SBTET_URLS.studentPortal,
  },
  {
    title: 'Biometric Student Attendance Lookup (PIN)',
    source: 'SBTET Attendance Portal',
    url: OFFICIAL_SBTET_URLS.attendance,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* 1. Compact Header */}
      <Header />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* 2. Clear Headline & Short Description */}
        <section className="text-center max-w-xl mx-auto space-y-2.5">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            SBTET Services, Simplified.
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Find official Telangana Polytechnic results, attendance, timetables, syllabus, hall
            tickets, and certificates in seconds.
          </p>
        </section>

        {/* 3. Universal Search Bar */}
        <ServiceSearch />

        {/* 4. Six Primary Service Cards */}
        <ServiceCardGrid />

        {/* 5. Latest Official Notifications */}
        <section
          id="notifications"
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Latest Official Notifications
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {OFFICIAL_NOTICES.map((notice) => (
              <a
                key={notice.title}
                href={notice.url}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-600 truncate">
                    {notice.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{notice.source} • External Official Portal</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </a>
            ))}
          </div>
        </section>

        {/* 6. Small Helpful Information Section */}
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
          <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">
              Before you open an official SBTET portal
            </p>
            <p>
              Keep your Polytechnic PIN ready (format <code className="font-mono">DDCCC-BBB-RRR</code>
              , e.g., <code className="font-mono">24001-CS-001</code>). For regular semester exams,
              SBTET requires 75% biometric attendance (65%–74.99% may require medical condonation
              and college approval).
            </p>
          </div>
        </section>
      </main>

      {/* 7. Simple Footer */}
      <Footer />
    </div>
  );
}
