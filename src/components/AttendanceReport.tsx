'use client';

import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Share2, Check } from 'lucide-react';
import type { CalculatorSnapshot } from './AttendanceCalculator';
import type { FuturePredictionResult } from '@/lib/calculations/attendance';

export function AttendanceReport({
  snapshot,
  prediction,
}: {
  snapshot: CalculatorSnapshot | null;
  prediction: FuturePredictionResult | null;
}) {
  const [copied, setCopied] = useState(false);

  function buildSummaryText(): string {
    if (!snapshot) return '';
    const { analysis } = snapshot;
    const lines = [
      'POLYCONNECT TG — Unofficial Attendance Calculation Summary',
      `Scheme: ${analysis.rule.label} (${snapshot.semester}, ${snapshot.session})`,
      `Days Conducted: ${snapshot.conductedDays} | Days Attended: ${snapshot.attendedDays}`,
      `Calculated Percentage: ${analysis.percentage}% (Threshold: ${analysis.rule.normalThresholdPct}%)`,
      `Eligibility Estimate: ${analysis.statusLabel}`,
      prediction ? `Future Recommendation: ${prediction.summaryText}` : '',
      `Calculation Date: ${new Date().toLocaleDateString('en-IN')}`,
      `Official Rule Source: ${analysis.rule.officialSource}`,
      'Note: Independent estimate only, not an official SBTET document.',
    ];
    return lines.filter(Boolean).join('\n');
  }

  function handleDownloadPdf() {
    if (!snapshot) return;
    const { analysis } = snapshot;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('POLYCONNECT TG', 14, 18);
    doc.setFontSize(11);
    doc.text('Unofficial Attendance Calculation Summary', 14, 25);
    doc.setFontSize(9);
    doc.setTextColor(180, 30, 30);
    doc.text(
      'DISCLAIMER: Independent calculation estimate only. Not an official SBTET Telangana document.',
      14,
      32
    );
    doc.setTextColor(20, 20, 20);
    doc.setFontSize(10);
    doc.text(`Applicable Scheme: ${analysis.rule.label}`, 14, 44);
    doc.text(`Academic Period: ${snapshot.semester} (${snapshot.session})`, 14, 51);
    doc.text(`Instructional Days Conducted: ${snapshot.conductedDays}`, 14, 58);
    doc.text(`Instructional Days Attended: ${snapshot.attendedDays}`, 14, 65);
    doc.text(
      `Calculated Attendance: ${analysis.percentage}% (Normal Threshold: ${analysis.rule.normalThresholdPct}%)`,
      14,
      72
    );
    doc.text(`Eligibility Estimate: ${analysis.statusLabel}`, 14, 79);

    let y = 89;
    if (prediction && prediction.valid) {
      const wrapped = doc.splitTextToSize(`Future Recommendation: ${prediction.summaryText}`, 180);
      doc.text(wrapped, 14, y);
      y += wrapped.length * 6 + 4;
    }

    doc.setFontSize(9);
    doc.text(`Calculation Date: ${new Date().toLocaleDateString('en-IN')}`, 14, y);
    doc.text(`Official Rule Source: ${analysis.rule.officialSource}`, 14, y + 6);

    doc.save('POLYCONNECT-TG-Unofficial-Attendance-Summary.pdf');
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Unofficial Attendance Calculation Summary',
          text,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          Attendance Report Generator
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {snapshot
            ? 'Download or share your Unofficial Attendance Calculation Summary.'
            : 'Calculate your attendance above to enable PDF report download and sharing.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2.5 shrink-0">
        <button
          type="button"
          disabled={!snapshot}
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold px-4 py-2.5 transition-colors"
        >
          <Download className="h-4 w-4" /> Download Unofficial PDF
        </button>
        <button
          type="button"
          disabled={!snapshot}
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 text-xs font-semibold px-4 py-2.5 transition-colors"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
          {copied ? 'Copied Summary' : 'Share Summary'}
        </button>
      </div>
    </section>
  );
}
