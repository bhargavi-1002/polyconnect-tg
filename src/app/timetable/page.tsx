'use client';

import { useEffect, useState } from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { formatDate } from '@/lib/utils';

interface ExamSlot {
  id: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  examTime: string;
}

const STORAGE_KEY = 'polyconnect_tg_timetable_v1';

export default function TimetablePage() {
  const [slots, setSlots] = useState<ExamSlot[]>([]);
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examTime, setExamTime] = useState('09:30 AM - 12:30 PM');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSlots(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  function saveSlots(next: ExamSlot[]) {
    setSlots(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const next = [
      ...slots,
      {
        id: crypto.randomUUID(),
        subjectCode: subjectCode.trim().toUpperCase(),
        subjectName: subjectName.trim(),
        examDate,
        examTime,
      },
    ].sort((a, b) => a.examDate.localeCompare(b.examDate));
    saveSlots(next);
    setSubjectCode('');
    setSubjectName('');
    setExamDate('');
  }

  function handleDelete(id: string) {
    saveSlots(slots.filter((s) => s.id !== id));
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Clock className="h-6 w-6 text-indigo-600" />
            Examination Timetable
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Save your SBTET examination dates locally on this device.
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Code (CS-401)"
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
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={examTime}
            onChange={(e) => setExamTime(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2"
          >
            <Plus className="h-4 w-4" /> Add Exam
          </button>
        </form>

        {slots.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
            No timetable entries saved yet. Add your exam schedule above.
          </div>
        ) : (
          <div className="space-y-2.5">
            {slots.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">
                      {s.subjectCode} — {s.subjectName}
                    </span>
                    <DataSourceBadge source="student_provided" />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(s.examDate)} • {s.examTime}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  aria-label="Delete timetable slot"
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
