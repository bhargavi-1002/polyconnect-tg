'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
} from '@/lib/attendance/pin';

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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120]">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10">
        {/* Hero Section with Direct PIN Input */}
        <section className="text-center max-w-2xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/60 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            SBTET Telangana Diploma Companion
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12]">
            Know Your Attendance Status in Seconds.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            Enter your Telangana Polytechnic PIN to check your live attendance percentage, safety
            status, and how many classes you can miss or need to attend.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm"
          >
            <label htmlFor="home-pin-input" className="sr-only">
              Polytechnic PIN
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="home-pin-input"
                type="text"
                required
                value={pin}
                onChange={(e) => setPin(formatSbtetPinInput(e.target.value))}
                placeholder="Enter PIN (e.g., 24001-CS-001)"
                autoComplete="off"
                inputMode="text"
                className="flex-1 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-base font-mono uppercase text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 focus:border-indigo-600"
              />
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold px-6 py-3 transition-colors shrink-0"
              >
                <Search className="h-4 w-4" />
                Track Attendance
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Format: DDCCC-BBB-RRR</span>
            <span>•</span>
            <Link
              href="/estimator"
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Open What-If Estimator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Small Dashboard Preview (Clearly Labelled as Sample Data) */}
        <section aria-label="Sample Attendance Preview" className="max-w-2xl mx-auto w-full">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Attendance Dashboard Preview
              </span>
              <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 text-[11px] font-semibold">
                Sample Data — Demonstration Only
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <AttendanceRing percentage={82.5} size={120} />

              <div className="flex-1 w-full grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-slate-500 dark:text-slate-400">Total Working Days</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    80
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-slate-500 dark:text-slate-400">Days Present</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                    66
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/40 p-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Sample Status: Safe (75% and above)</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Short Privacy Note & About Section */}
        <section
          id="about"
          className="max-w-2xl mx-auto w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3 text-xs text-slate-600 dark:text-slate-300"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-4 w-4 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                About SBTET Connect &amp; Privacy
              </h2>
              <p className="leading-relaxed">
                SBTET Connect is an independent companion built for Telangana Polytechnic diploma
                students. No login, phone number, or SBTET password is ever required. Live
                attendance is fetched directly on demand without public caching, and you can
                optionally save your PIN on this device only.
              </p>
              <Link
                href="/privacy"
                className="inline-block font-semibold text-indigo-700 dark:text-indigo-400 hover:underline"
              >
                Read full Privacy Policy →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
