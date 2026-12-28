'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
} from '@/lib/attendance/pin';

const STEPS = [
  {
    step: '1',
    title: 'Enter your PIN',
    desc: 'Type your Polytechnic PIN (like 24001-CS-001). We format it automatically.',
    icon: ClipboardCheck,
  },
  {
    step: '2',
    title: 'See your status',
    desc: 'Get a clear Safe, Condonation, or Shortage verdict in under 10 seconds.',
    icon: Sparkles,
  },
  {
    step: '3',
    title: 'Plan ahead',
    desc: 'Know how many classes you can miss or need to attend to stay at 75%.',
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  const router = useRouter();
  const [pin, setPin] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_PIN_STORAGE_KEY);
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate remembered PIN on client
        setPin(formatSbtetPinInput(saved));
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    const formatted = formatSbtetPinInput(pin);
    if (!formatted) return;
    try {
      window.sessionStorage.setItem(PENDING_PIN_SESSION_KEY, formatted);
    } catch {
      // Ignore storage errors
    }
    router.push('/attendance');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main
        id="main-content"
        className="relative flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 overflow-hidden"
      >
        {/* Slowly moving ambient aurora gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[340px] rounded-full bg-gradient-to-tr from-indigo-600/25 via-violet-600/20 to-cyan-500/20 blur-3xl animate-aurora"
        />

        {/* Hero with Glowing PIN Input */}
        <section className="relative text-center max-w-2xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-950/60 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
            SBTET Telangana Attendance Companion
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.15]">
            Know Your Attendance{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-400 bg-clip-text text-transparent">
              in Seconds.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            Check your Telangana Polytechnic attendance, see if you are on track for exams, and
            find out how many classes you can miss or need to attend.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            className="max-w-xl mx-auto rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md p-3 sm:p-4 shadow-sm transition-shadow focus-within:shadow-[0_0_28px_rgba(99,102,241,0.28)] focus-within:border-indigo-500"
          >
            <label htmlFor="home-pin-input" className="sr-only">
              Polytechnic PIN
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="home-pin-input"
                type="text"
                required
                value={pin}
                onChange={(e) => setPin(formatSbtetPinInput(e.target.value))}
                placeholder="e.g., 24001-CS-001"
                autoComplete="off"
                className="flex-1 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-base font-mono uppercase text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
              />
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 hover:opacity-95 active:scale-[0.98] text-white text-sm font-semibold px-6 py-3 shadow-md transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                <Search className="h-4 w-4" />
                Track Attendance
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span>Format: DDCCC-BBB-RRR</span>
            <span aria-hidden="true">•</span>
            <Link
              href="/estimator"
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400 hover:underline py-1"
            >
              Open What-If Estimator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* 3-Step How It Works */}
        <section aria-label="How it works" className="space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 text-center">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clearly Labelled Sample Preview */}
        <section aria-label="Sample Attendance Preview" className="max-w-3xl mx-auto w-full">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sample Result Preview
              </span>
              <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 px-3 py-0.5 text-xs font-semibold">
                Sample Data — Demonstration Only
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <AttendanceRing percentage={82.5} size={124} animate={false} />

              <div className="flex-1 w-full grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Total Working Days</p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    80
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Days Present</p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    66
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-xs sm:text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>You are safe. You can miss 8 classes. (Sample)</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Note & About */}
        <section
          id="about"
          className="max-w-3xl mx-auto w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                About SBTET Connect &amp; Your Privacy
              </h2>
              <p className="leading-relaxed">
                SBTET Connect is an independent attendance companion for Telangana Polytechnic
                diploma students. No login, phone number, or SBTET password is required.
                Attendance responses are never cached in public or offline storage.
              </p>
              <Link
                href="/privacy"
                className="inline-block font-semibold text-indigo-700 dark:text-indigo-400 hover:underline py-1"
              >
                Read Privacy Policy →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
