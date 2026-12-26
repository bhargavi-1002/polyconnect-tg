'use client';

import { useEffect, useState } from 'react';
import { Settings, Trash2, CheckCircle2, Download } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { ThemeToggle } from '@/components/theme-toggle';
import { DEFAULT_PREFS, localStore, type LocalStudentPrefs } from '@/lib/local-store';

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<LocalStudentPrefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    setPrefs(localStore.getPrefs());
  }, []);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    localStore.setPrefs(prefs);
    setSaved(true);
    setCleared(false);
    setTimeout(() => setSaved(false), 2500);
  }

  function handleClearLocal() {
    localStore.clearAllLocalData();
    setPrefs(DEFAULT_PREFS);
    setCleared(true);
  }

  function handleExportLocal() {
    const payload = {
      exportedAt: new Date().toISOString(),
      prefs: localStore.getPrefs(),
      attendance: localStore.getAttendance(),
      results: localStore.getResults(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'polyconnect-tg-local-data.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6 text-indigo-600" />
            Device Preferences &amp; Local Data
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Stored locally on your device—no account required. Clear anytime.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          {saved && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Preferences saved on this device.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Student Name (Optional)</label>
              <input
                type="text"
                value={prefs.studentName}
                onChange={(e) => setPrefs({ ...prefs, studentName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Polytechnic College</label>
              <input
                type="text"
                value={prefs.collegeName}
                onChange={(e) => setPrefs({ ...prefs, collegeName: e.target.value })}
                placeholder="e.g., Govt Polytechnic Masab Tank"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Diploma Branch</label>
              <select
                value={prefs.branchCode}
                onChange={(e) => setPrefs({ ...prefs, branchCode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {['CSE', 'ECE', 'EEE', 'ME', 'CE', 'AIML', 'IT', 'AUTO'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Current Semester</label>
              <input
                type="number"
                min={1}
                max={6}
                value={prefs.semester}
                onChange={(e) => setPrefs({ ...prefs, semester: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Regulation</label>
              <select
                value={prefs.regulation}
                onChange={(e) => setPrefs({ ...prefs, regulation: e.target.value as 'C-21' | 'C-24' | 'C-18' })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="C-21">C-21</option>
                <option value="C-24">C-24</option>
                <option value="C-18">C-18</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Attendance Target (%)</label>
              <input
                type="number"
                min={50}
                max={95}
                value={prefs.targetAttendancePct}
                onChange={(e) => setPrefs({ ...prefs, targetAttendancePct: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2"
          >
            Save Device Preferences
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Theme</h2>
            <p className="text-xs text-slate-500">Light or Dark mode</p>
          </div>
          <ThemeToggle />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Export or Clear Locally Stored Data</h2>
            <p className="text-xs text-slate-500">
              Download your local attendance &amp; results or wipe them from this browser.
            </p>
            {cleared && <p className="text-xs text-emerald-600 mt-1">All local data cleared.</p>}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportLocal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold"
            >
              <Download className="h-4 w-4" /> Export JSON
            </button>
            <button
              type="button"
              onClick={handleClearLocal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-semibold"
            >
              <Trash2 className="h-4 w-4" /> Clear Local Data
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
