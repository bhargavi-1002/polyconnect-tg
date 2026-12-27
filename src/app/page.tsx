'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import {
  formatSbtetPinInput,
  PENDING_PIN_SESSION_KEY,
  SAVED_PIN_STORAGE_KEY,
} from '@/lib/attendance/pin';

const STEPS = [
  {
    step: '01',
    title: 'Enter your PIN',
    desc: 'Type your Polytechnic PIN (like 24001-CS-001). We format it automatically.',
    icon: ClipboardCheck,
    accent: 'bg-[#c8ff4d] text-[#0a0a0f]',
  },
  {
    step: '02',
    title: 'Instant status',
    desc: 'See your percentage and exam eligibility in seconds.',
    icon: Sparkles,
    accent: 'bg-[#7c5cff] text-white',
  },
  {
    step: '03',
    title: 'Full breakdown',
    desc: 'Inspect monthly bars, daily calendar squares, and PDF export.',
    icon: CheckCircle2,
    accent: 'bg-[#ff7a9c] text-[#0a0a0f]',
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
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#f5f5f7]">
      <Header />

      <main
        id="main-content"
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8"
      >
        {/* Top Desktop 2-Column Hero + Sample Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 rounded-[32px] bg-[#16161f] p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#222230] px-3.5 py-1.5 text-xs font-bold text-[#c8ff4d]">
                SBTET Telangana Companion
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
                Your attendance,{' '}
                <span className="text-[#c8ff4d]">crystal clear.</span>
              </h1>

              <p className="text-sm sm:text-base font-medium text-[#9a9ab0] max-w-xl leading-relaxed">
                Enter your Telangana Polytechnic PIN to check your live percentage, monthly bars,
                and daily attendance calendar in seconds.
              </p>
            </div>

            <form onSubmit={handleHeroSubmit} className="space-y-3">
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
                  className="flex-1 min-h-[56px] rounded-[20px] bg-[#0a0a0f] px-5 py-3 text-base font-mono font-bold uppercase text-white placeholder:text-[#6e6e85] focus:outline-none focus:ring-2 focus:ring-[#c8ff4d]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-[20px] bg-[#c8ff4d] hover:opacity-90 active:scale-[0.98] text-[#0a0a0f] text-sm font-extrabold px-7 py-3 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Search className="h-4 w-4" />
                  Track Attendance
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#9a9ab0] pt-1">
                <span>Format: DDCCC-BBB-RRR</span>
                <Link
                  href="/estimator"
                  className="inline-flex items-center gap-1 font-bold text-[#c8ff4d] hover:underline"
                >
                  Open Estimator <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </form>
          </section>

          {/* Sample Preview Block */}
          <section
            aria-label="Sample Attendance Preview"
            className="lg:col-span-5 rounded-[32px] bg-[#c8ff4d] text-[#0a0a0f] p-6 sm:p-8 flex flex-col justify-between space-y-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Sample Preview
              </span>
              <span className="rounded-full bg-[#0a0a0f]/10 px-3 py-1 text-[11px] font-bold">
                Sample Data
              </span>
            </div>

            <div>
              <p className="text-[72px] sm:text-[88px] font-extrabold leading-none tracking-tighter tabular-nums">
                82.5%
              </p>
              <p className="text-sm font-bold mt-2">Eligible (75% and above)</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[20px] bg-[#7c5cff] text-white p-4">
                <p className="text-xs font-medium opacity-85">Present</p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">66</p>
              </div>
              <div className="rounded-[20px] bg-[#ff7a9c] text-[#0a0a0f] p-4">
                <p className="text-xs font-bold opacity-85">Absent</p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">14</p>
              </div>
            </div>
          </section>
        </div>

        {/* 3-Step How It Works */}
        <section aria-label="How it works" className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-[28px] bg-[#16161f] p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-xs font-extrabold ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-extrabold text-[#9a9ab0]">{item.step}</span>
                </div>
                <h2 className="text-base font-extrabold text-white">{item.title}</h2>
                <p className="text-xs sm:text-sm font-medium text-[#9a9ab0] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Privacy & About */}
        <section
          id="about"
          className="rounded-[28px] bg-[#16161f] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5 max-w-2xl">
            <ShieldCheck className="h-5 w-5 text-[#c8ff4d] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-white">
                Private by design — no login or SBTET password
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#9a9ab0] leading-relaxed">
                SBTET Connect is an independent companion for Telangana Polytechnic students.
                Attendance responses are never cached in public or offline storage.
              </p>
            </div>
          </div>
          <Link
            href="/privacy"
            className="inline-flex min-h-[48px] items-center justify-center rounded-[18px] bg-[#222230] hover:bg-[#2c2c3d] px-5 text-xs font-bold text-white shrink-0 transition-colors"
          >
            Privacy Policy →
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
