'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import {
  AttendanceCalculator,
  type CalculatorSnapshot,
} from '@/components/AttendanceCalculator';
import { FutureAttendancePredictor } from '@/components/FutureAttendancePredictor';
import { AttendanceRuleGuide } from '@/components/AttendanceRuleGuide';
import { AttendanceReport } from '@/components/AttendanceReport';
import type { FuturePredictionResult } from '@/lib/calculations/attendance';

export default function HomePage() {
  const [snapshot, setSnapshot] = useState<CalculatorSnapshot | null>(null);
  const [prediction, setPrediction] = useState<FuturePredictionResult | null>(null);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Hero */}
        <section className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            No Login Required • Local Calculation Only
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Check Your Attendance in Seconds.
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Understand your SBTET attendance status and plan your remaining instructional days.
          </p>
        </section>

        {/* 1. Attendance Calculator */}
        <AttendanceCalculator onCalculated={setSnapshot} />

        {/* 2. Future Attendance Predictor */}
        <FutureAttendancePredictor
          initialCompleted={snapshot?.conductedDays}
          initialAttended={snapshot?.attendedDays}
          defaultThreshold={snapshot?.analysis.rule.normalThresholdPct ?? 75}
          onPredicted={setPrediction}
        />

        {/* 3. Attendance Report Generator */}
        <AttendanceReport snapshot={snapshot} prediction={prediction} />

        {/* 4. SBTET Attendance Rule Guide */}
        <AttendanceRuleGuide />

        {/* About & Footer */}
        <footer
          id="about"
          className="border-t border-slate-200 dark:border-slate-800 pt-6 space-y-3 text-xs text-slate-500"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <p>
              <strong>Disclaimer:</strong> POLYCONNECT TG is an independent attendance utility for
              Telangana Polytechnic students and is not an official SBTET Telangana or government
              service. All calculations are local estimates based on student-entered numbers.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://sbtet.telangana.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-indigo-600 hover:underline"
              >
                Official SBTET Website ↗
              </a>
              <Link href="/rules" className="hover:text-indigo-600">
                Attendance Rules
              </Link>
              <Link href="/privacy" className="hover:text-indigo-600">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-indigo-600">
                Terms &amp; Disclaimer
              </Link>
            </div>
            <span>Contact: support@polyconnect-tg.local</span>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
