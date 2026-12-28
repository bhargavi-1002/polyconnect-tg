'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Search, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BrandLogo } from '@/components/BrandLogo';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
} from '@/lib/attendance/pin';

const STEPS = [
  {
    title: 'Enter PIN',
    desc: 'Type your Polytechnic PIN.',
    icon: ClipboardCheck,
  },
  {
    title: 'Track',
    desc: 'Tap Track Attendance.',
    icon: Search,
  },
  {
    title: 'See result',
    desc: 'Check your percentage and status.',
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
    <div className="min-h-[100dvh] flex flex-col justify-between">
      <Header />

      <main
        id="main-content"
        className="relative flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col justify-center gap-4 sm:gap-5 overflow-hidden"
      >
        {/* Slowly moving ambient aurora gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[280px] rounded-full bg-gradient-to-tr from-indigo-600/25 via-violet-600/20 to-cyan-500/20 blur-3xl animate-aurora"
        />

        {/* Hero with Glowing PIN Input */}
        <section className="relative text-center max-w-2xl mx-auto space-y-3">
          <div
            className="animate-reveal animate-float-subtle inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-950/60 backdrop-blur-sm pl-1.5 pr-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shadow-xs"
            style={{ animationDelay: '0ms' }}
          >
            <BrandLogo className="h-5 w-5 rounded-md shrink-0" />
            <span>For Telangana Polytechnic students</span>
          </div>

          <h1
            className="animate-reveal text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.15]"
            style={{ animationDelay: '140ms' }}
          >
            Know Your Attendance{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-400 bg-clip-text text-transparent">
              in Seconds.
            </span>
          </h1>

          <p
            className="animate-reveal text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed"
            style={{ animationDelay: '260ms' }}
          >
            Check your Telangana Polytechnic attendance, see if you are on track for exams, and
            find out how many classes you can miss or need to attend.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            style={{ animationDelay: '380ms' }}
            className="animate-reveal max-w-xl mx-auto rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md p-2.5 sm:p-3 shadow-sm hover:shadow-md transition-all duration-200 focus-within:shadow-[0_0_28px_rgba(99,102,241,0.28)] focus-within:border-indigo-500"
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
          </div>
        </section>

        {/* 3-Step How It Works */}
        <section aria-label="How it works" className="space-y-2.5">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 text-center">
            How it works
          </h2>
          <div className="relative">
            {/* Thin connecting line: vertical on phones, horizontal on desktop */}
            <div
              aria-hidden="true"
              className="md:hidden absolute top-5 bottom-5 left-7 w-px bg-slate-200 dark:bg-slate-800 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-1/2 left-12 right-12 h-px bg-slate-200 dark:bg-slate-800 -translate-y-1/2 pointer-events-none"
            />
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
              {STEPS.map((item, idx) => {
                const Icon = item.icon;
                const handleStepClick = () => {
                  if (idx === 0) {
                    const input = document.getElementById('home-pin-input') as HTMLInputElement | null;
                    input?.focus();
                    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  } else if (idx === 1) {
                    if (pin.trim()) {
                      window.sessionStorage.setItem(PENDING_PIN_SESSION_KEY, pin.trim().toUpperCase());
                      router.push('/attendance');
                    } else {
                      const input = document.getElementById('home-pin-input') as HTMLInputElement | null;
                      input?.focus();
                      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  } else {
                    router.push('/attendance');
                  }
                };
                return (
                  <ScrollReveal key={item.title} delayMs={idx * 160} className="h-full">
                    <button
                      type="button"
                      onClick={handleStepClick}
                      className="group w-full h-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-indigo-400/60 dark:hover:border-indigo-500/50 active:scale-[0.99] transition-all duration-200 flex items-center md:flex-col md:items-center md:text-center gap-3 md:gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 group-hover:scale-110 transition-transform duration-200">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="space-y-0.5">
                        <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-50">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Compact About & Privacy Strip */}
        <ScrollReveal delayMs={60}>
          <section
            id="about"
            aria-label="About and Privacy"
            className="max-w-3xl mx-auto w-full rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-gradient-to-r from-indigo-50/95 via-indigo-50/70 to-violet-50/95 dark:from-indigo-950/65 dark:via-slate-900/90 dark:to-violet-950/55 px-4 py-3 shadow-xs hover:shadow-sm transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center gap-2.5 text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 dark:bg-indigo-500 px-2 py-0.5 text-[11px] font-semibold text-white shrink-0">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                About
              </span>
              <span>No login, no SBTET password, and attendance data is never cached.</span>
            </div>
            <Link
              href="/privacy"
              className="group inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0"
            >
              <span>Privacy Policy</span>
              <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </section>
        </ScrollReveal>
      </main>

      <Footer />
    </div>
  );
}
