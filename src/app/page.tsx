import Link from 'next/link';
import {
  Cpu,
  Award,
  CheckSquare,
  Compass,
  Bell,
  BookOpen,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

const SERVICES = [
  {
    href: '/results',
    icon: Award,
    title: 'SBTET Semester Results',
    desc: 'Direct PIN validation, C-21/C-24 SGPA & percentage calculator, and unofficial PDF summary—no login needed.',
  },
  {
    href: '/attendance',
    icon: CheckSquare,
    title: 'Attendance & Condonation Predictor',
    desc: 'Track subject attendance against SBTET 75% / 65% rules and calculate exact classes needed.',
  },
  {
    href: '/polycet',
    icon: Compass,
    title: 'TG POLYCET Counselling',
    desc: 'Application, hall ticket, rank card, certificate verification, web options & seat allotment links.',
  },
  {
    href: '/notifications',
    icon: Bell,
    title: 'SBTET Notification Center',
    desc: 'Exam fee deadlines, revaluation circulars, supplementary alerts, and ePASS scholarships.',
  },
  {
    href: '/materials',
    icon: BookOpen,
    title: 'Branch-wise Study Materials',
    desc: 'Syllabus, previous question papers, and notes organized by CSE, ECE, EEE, ME, CE, and AI & ML.',
  },
  {
    href: '/backlogs',
    icon: AlertCircle,
    title: 'Backlog Tracker',
    desc: 'Monitor pending subjects across semesters and plan supplementary exam attempts.',
  },
];

const FAQS = [
  {
    q: 'Do I have to create an account to use POLYCONNECT TG?',
    a: 'No! POLYCONNECT TG is built with a No-Login-First architecture. You can check notifications, use the SBTET result analyzer, calculate attendance, and browse study materials immediately.',
  },
  {
    q: 'Is my Polytechnic PIN stored in URLs or shared?',
    a: 'Never. PINs are validated locally and never placed in URLs, analytics, or logs. You can clear all locally stored data with one click in Settings.',
  },
  {
    q: 'Is POLYCONNECT TG an official SBTET Telangana website?',
    a: 'No. We are an independent student academic companion that links directly to official SBTET and TG POLYCET portals and clearly labels Official vs. Student-Provided data.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#070b14]">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/85 dark:bg-slate-950/85 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white block leading-none">
                POLYCONNECT TG
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Everything About Your Polytechnic Life
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link href="/results" className="hover:text-indigo-600">Results</Link>
            <Link href="/attendance" className="hover:text-indigo-600">Attendance</Link>
            <Link href="/polycet" className="hover:text-indigo-600">TG POLYCET</Link>
            <Link href="/materials" className="hover:text-indigo-600">Materials</Link>
            <Link href="/notifications" className="hover:text-indigo-600">Circulars</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:opacity-95 rounded-xl shadow-sm"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative pt-16 pb-20 sm:pt-24 sm:pb-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/80 via-slate-50 to-slate-50 dark:from-indigo-950/40 dark:via-[#070b14] dark:to-[#070b14]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            No-Login-First • Built for SBTET Telangana &amp; TG POLYCET Students
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1] max-w-4xl mx-auto">
            Your Entire Polytechnic Journey,{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
              One Platform.
            </span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            Check your results, track attendance, access examination updates and stay connected
            with everything happening in your academic life.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-lg shadow-indigo-500/25"
            >
              Get Started — No Login Required
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/polycet"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              TG POLYCET Admissions
            </Link>
          </div>

          {/* Dashboard Preview */}
          <div className="mt-14 max-w-5xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-2xl p-5 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <span className="text-xs font-semibold text-slate-500">
                POLYCONNECT TG — Student Dashboard Preview
              </span>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
                Instant Local + Optional Cloud Sync
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500">SBTET Attendance</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">82.5%</p>
                <p className="text-xs text-slate-500 mt-1">Safe (&ge; 75% norm)</p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500">C-21 Sem 4 SGPA</p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">8.65</p>
                <p className="text-xs text-slate-500 mt-1">81.2% • 0 Backlogs</p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500">POLYCET Counselling</p>
                <p className="mt-1 text-lg font-bold text-blue-600">5 Stages</p>
                <p className="text-xs text-slate-500 mt-1">Official portal links</p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500">Study Materials</p>
                <p className="mt-1 text-lg font-bold text-violet-600">8 Branches</p>
                <p className="text-xs text-slate-500 mt-1">CSE, ECE, EEE, ME, CE, AI&amp;ML</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-16 bg-white dark:bg-slate-950/60 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10">
            Academic Services — Instant Access Without Login
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-6 hover:border-indigo-400 transition-all"
                >
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold group-hover:text-indigo-600">{s.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {s.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust & FAQ */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="rounded-3xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30 p-6 sm:p-8">
          <h2 className="text-xl font-bold flex items-center gap-2 mb-3">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            Trust, Transparency &amp; Privacy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            {[
              'Officially Verified — From authorized SBTET / college integrations',
              'Student Provided — Saved locally on your device or your private account',
              'Public Information — Official SBTET & TG POLYCET circulars with source links',
            ].map((t) => (
              <div key={t} className="flex items-start gap-2 rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl font-bold text-center mb-6">Frequently Asked Questions</h2>
          {FAQS.map((f) => (
            <div key={f.q} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-bold">{f.q}</h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 py-6 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>POLYCONNECT TG — Independent Academic Companion for Telangana Polytechnic Students</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-indigo-600">Privacy</Link>
            <Link href="/terms" className="hover:text-indigo-600">Terms</Link>
            <Link href="/settings" className="hover:text-indigo-600">Clear Local Data</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
