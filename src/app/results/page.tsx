'use client';

import { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Award, Plus, Download, Trash2, ExternalLink, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { SbtetTrendChart } from '@/components/charts';
import {
  computeSbtetResult,
  validateSbtetPin,
  type SbtetSubjectInput,
} from '@/lib/calculations/sbtet';
import { localStore, type LocalSbtetResult } from '@/lib/local-store';

export default function SbtetResultsPage() {
  const [results, setResults] = useState<LocalSbtetResult[]>([]);
  const [pinInput, setPinInput] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);

  const [regulation, setRegulation] = useState<'C-21' | 'C-24' | 'C-18' | 'OTHER'>('C-21');
  const [semester, setSemester] = useState(1);
  const [examSession, setExamSession] = useState('Regular');
  const [subjects, setSubjects] = useState<SbtetSubjectInput[]>([
    {
      subjectCode: 'CS-105',
      subjectName: 'Programming in C',
      internalMarks: 18,
      externalMarks: 56,
      maxMarks: 100,
      credits: 4,
    },
  ]);

  useEffect(() => {
    setResults(localStore.getResults());
  }, []);

  const preview = useMemo(
    () => computeSbtetResult(subjects, regulation),
    [subjects, regulation]
  );

  function handleCheckPin() {
    if (!pinInput.trim()) return;
    const valid = validateSbtetPin(pinInput);
    setPinStatus(
      valid
        ? 'Valid SBTET PIN format detected. Official SBTET portal requires CAPTCHA verification—use the official portal button below, then enter or import your marks here to compute SGPA and backlogs.'
        : 'PIN format looks different from standard SBTET (e.g., 23001-CS-001). You can still verify on the official SBTET portal.'
    );
  }

  function addSubjectRow() {
    setSubjects((prev) => [
      ...prev,
      {
        subjectCode: '',
        subjectName: '',
        internalMarks: 0,
        externalMarks: 0,
        maxMarks: 100,
        credits: 3,
      },
    ]);
  }

  function updateSubject(idx: number, patch: Partial<SbtetSubjectInput>) {
    setSubjects((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const computed = computeSbtetResult(subjects, regulation);
    const entry: LocalSbtetResult = {
      id: crypto.randomUUID(),
      regulation,
      semester,
      examSession,
      totalMarks: computed.totalMarks,
      maxMarks: computed.maxMarks,
      percentage: computed.percentage,
      sgpa: computed.sgpa,
      passedSubjects: computed.passedSubjects,
      failedSubjects: computed.failedSubjects,
      backlogCount: computed.backlogCount,
      status: computed.status,
      dataSource: 'student_provided',
      subjects: computed.subjects,
      createdAt: new Date().toISOString(),
    };
    const next = [...results, entry];
    setResults(next);
    localStore.setResults(next);
  }

  function handleDelete(id: string) {
    const next = results.filter((r) => r.id !== id);
    setResults(next);
    localStore.setResults(next);
  }

  function downloadPdf(res: LocalSbtetResult) {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('POLYCONNECT TG — SBTET Result Summary', 14, 18);
    doc.setFontSize(9);
    doc.setTextColor(180, 30, 30);
    doc.text(
      'UNOFFICIAL ACADEMIC SUMMARY — NOT AN OFFICIAL SBTET TELANGANA MARKSHEET.',
      14,
      25
    );
    doc.setTextColor(20, 20, 20);
    doc.setFontSize(10);
    doc.text(
      `Regulation: ${res.regulation} | Semester: ${res.semester} | Session: ${res.examSession}`,
      14,
      35
    );
    doc.text(
      `Total: ${res.totalMarks} / ${res.maxMarks} (${res.percentage}%) | SGPA: ${res.sgpa ?? 'N/A'} | Backlogs: ${res.backlogCount}`,
      14,
      42
    );
    let y = 54;
    doc.setFontSize(9);
    res.subjects.forEach((s) => {
      doc.text(
        `${s.subjectCode} | ${s.subjectName.slice(0, 28)} | ${s.internalMarks}+${s.externalMarks}=${s.totalMarks}/${s.maxMarks} | ${s.grade} | ${s.status}`,
        14,
        y
      );
      y += 6;
    });
    doc.save(`POLYCONNECT-Sem-${res.semester}-${res.regulation}.pdf`);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Award className="h-6 w-6 text-indigo-600" />
            SBTET Semester Results &amp; Analyzer
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            No login required. PINs are never exposed in URLs or logs.
          </p>
        </div>

        {/* Direct PIN Lookup Helper */}
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            Direct SBTET Result Portal &amp; PIN Check
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter SBTET PIN (e.g., 23001-CS-001)"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleCheckPin}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2"
            >
              Validate PIN
            </button>
            <a
              href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold"
            >
              Official SBTET Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {pinStatus && <p className="text-xs text-slate-700 dark:text-slate-300">{pinStatus}</p>}
        </div>

        {/* Trend Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold mb-3">Semester Progress</h2>
          <SbtetTrendChart
            data={[...results]
              .sort((a, b) => a.semester - b.semester)
              .map((r) => ({ semester: `Sem ${r.semester}`, percentage: r.percentage }))}
          />
        </div>

        {/* Calculator & Entry Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">SBTET Automatic Result Calculator</h2>
            <span className="text-[11px] text-slate-500">{preview.gradingNote}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={regulation}
              onChange={(e) => setRegulation(e.target.value as 'C-21' | 'C-24' | 'C-18' | 'OTHER')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="C-21">SBTET C-21 Regulation</option>
              <option value="C-24">SBTET C-24 Regulation</option>
              <option value="C-18">SBTET C-18 (Percentage)</option>
              <option value="OTHER">Other Regulation</option>
            </select>
            <input
              type="number"
              min={1}
              max={6}
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              placeholder="Semester (1-6)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={examSession}
              onChange={(e) => setExamSession(e.target.value)}
              placeholder="Session (Regular / Supply)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            {subjects.map((sub, i) => (
              <div key={i} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Code"
                  value={sub.subjectCode}
                  onChange={(e) => updateSubject(i, { subjectCode: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Subject Name"
                  value={sub.subjectName}
                  onChange={(e) => updateSubject(i, { subjectName: e.target.value })}
                  className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Internal"
                  value={sub.internalMarks}
                  onChange={(e) => updateSubject(i, { internalMarks: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="External"
                  value={sub.externalMarks}
                  onChange={(e) => updateSubject(i, { externalMarks: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  placeholder="Credits"
                  value={sub.credits}
                  onChange={(e) => updateSubject(i, { credits: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={addSubjectRow}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              <Plus className="h-4 w-4" /> Add Subject
            </button>
            <div className="text-xs">
              Preview: <strong>{preview.percentage}%</strong>
              {preview.sgpa !== null ? ` • SGPA ${preview.sgpa}` : ''} • Backlogs:{' '}
              <strong>{preview.backlogCount}</strong>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5"
            >
              Save to Device
            </button>
          </div>
        </form>

        {/* Saved Results */}
        <div className="space-y-3">
          {results.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">
                    Sem {r.semester} ({r.regulation}) — {r.examSession}
                  </span>
                  <DataSourceBadge source={r.dataSource} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {r.totalMarks} / {r.maxMarks} ({r.percentage}%)
                  {r.sgpa !== null ? ` • SGPA ${r.sgpa}` : ''} • Passed: {r.passedSubjects} •
                  Backlogs: {r.backlogCount}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadPdf(r)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" /> Unofficial PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
