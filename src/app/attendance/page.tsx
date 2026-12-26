'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Calculator, Plus, Trash2, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { AttendanceBarChart } from '@/components/charts';
import { calculateAttendanceMetrics } from '@/lib/calculations/attendance';
import { localStore, type LocalAttendanceItem } from '@/lib/local-store';

export default function AttendancePage() {
  const [items, setItems] = useState<LocalAttendanceItem[]>([]);
  const [targetPct, setTargetPct] = useState(75);
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [conducted, setConducted] = useState(30);
  const [attended, setAttended] = useState(24);
  const [simConducted, setSimConducted] = useState(80);
  const [simAttended, setSimAttended] = useState(54);

  useEffect(() => {
    setItems(localStore.getAttendance());
    setTargetPct(localStore.getPrefs().targetAttendancePct || 75);
  }, []);

  const overall = useMemo(() => {
    const totalC = items.reduce((s, i) => s + i.conducted, 0);
    const totalA = items.reduce((s, i) => s + i.attended, 0);
    return calculateAttendanceMetrics(totalC, totalA, targetPct);
  }, [items, targetPct]);

  const sim = useMemo(
    () => calculateAttendanceMetrics(simConducted, simAttended, targetPct),
    [simConducted, simAttended, targetPct]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (attended > conducted) return;
    const next: LocalAttendanceItem[] = [
      ...items,
      {
        id: crypto.randomUUID(),
        subjectCode: subjectCode.trim().toUpperCase(),
        subjectName: subjectName.trim(),
        semester: localStore.getPrefs().semester || 1,
        conducted,
        attended,
        dataSource: 'student_provided',
        updatedAt: new Date().toISOString(),
      },
    ];
    setItems(next);
    localStore.setAttendance(next);
    setSubjectCode('');
    setSubjectName('');
  }

  function handleDelete(id: string) {
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    localStore.setAttendance(next);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CheckSquare className="h-6 w-6 text-indigo-600" />
              SBTET Attendance &amp; Condonation Predictor
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              SBTET norms: &ge;75% Safe, 65%–74.9% Condonation Zone, &lt;65% Shortage.
            </p>
          </div>
          <a
            href="https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
          >
            Official SBTET Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Overall Attendance</p>
            <p className="mt-1 text-2xl font-bold">
              {overall.conducted > 0 ? `${overall.percentage}%` : '—'}
            </p>
            <p className="text-xs text-slate-500">
              {overall.attended} / {overall.conducted} ({overall.missed} missed)
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">SBTET Status</p>
            <p className="mt-1 text-xl font-bold uppercase text-indigo-600">
              {overall.conducted > 0 ? overall.status : 'No data'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Predictor</p>
            <p className="mt-1 text-lg font-bold">
              {overall.conducted === 0
                ? 'Add subjects below'
                : overall.classesNeededForTarget > 0
                  ? `Attend next ${overall.classesNeededForTarget} classes`
                  : `Can miss ${overall.classesCanMiss} classes`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold mb-3">Subject-wise Chart</h2>
            <AttendanceBarChart
              data={items.map((i) => ({
                subject: i.subjectCode || i.subjectName.slice(0, 8),
                percentage: i.conducted > 0 ? Number(((i.attended / i.conducted) * 100).toFixed(1)) : 0,
              }))}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Calculator className="h-4 w-4 text-indigo-600" />
              Attendance Shortage Calculator
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Conducted</label>
                <input
                  type="number"
                  value={simConducted}
                  onChange={(e) => setSimConducted(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Attended</label>
                <input
                  type="number"
                  value={simAttended}
                  onChange={(e) => setSimAttended(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 p-3.5 text-xs">
              <strong>{sim.percentage}% ({sim.status.toUpperCase()})</strong> —{' '}
              {sim.classesNeededForTarget > 0
                ? `Attend ${sim.classesNeededForTarget} consecutive classes to reach ${targetPct}%.`
                : `You can miss ${sim.classesCanMiss} classes and stay ≥ ${targetPct}%.`}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Code (CS-301)"
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Subject Name"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              required
              placeholder="Attended"
              value={attended}
              onChange={(e) => setAttended(Number(e.target.value))}
              className="w-1/2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              required
              placeholder="Total"
              value={conducted}
              onChange={(e) => setConducted(Number(e.target.value))}
              className="w-1/2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="space-y-2.5">
          {items.map((item) => {
            const m = calculateAttendanceMetrics(item.conducted, item.attended, targetPct);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">
                      {item.subjectCode} — {item.subjectName}
                    </span>
                    <DataSourceBadge source={item.dataSource} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.attended} / {item.conducted} ({m.percentage}%) • {m.status.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
