'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { createClient } from '@/lib/supabase/client';

interface MaterialRow {
  id: string;
  title: string;
  branch_code: string;
  semester: number;
  subject_name: string;
  regulation: string;
  material_type: string;
  resource_url: string;
  description: string;
}

const BRANCHES = ['All', 'CSE', 'ECE', 'EEE', 'ME', 'CE', 'AIML', 'IT', 'AUTO'];
const REGULATIONS = ['All', 'C-21', 'C-24', 'C-18'];

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [branch, setBranch] = useState('All');
  const [regulation, setRegulation] = useState('All');
  const [semester, setSemester] = useState('All');
  const [subjectQuery, setSubjectQuery] = useState('');

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from('study_materials')
      .select('*')
      .order('branch_code')
      .order('semester')
      .then(({ data }) => {
        if (data) setMaterials(data as MaterialRow[]);
      });
  }, []);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      if (branch !== 'All' && m.branch_code !== branch) return false;
      if (regulation !== 'All' && m.regulation !== regulation) return false;
      if (semester !== 'All' && String(m.semester) !== semester) return false;
      if (subjectQuery.trim()) {
        const q = subjectQuery.toLowerCase();
        return (
          m.subject_name.toLowerCase().includes(q) || m.title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, branch, regulation, semester, subjectQuery]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-indigo-600" />
            Study Materials
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Filter syllabus, question papers, and notes by branch, semester, subject, and
            regulation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                Branch: {b}
              </option>
            ))}
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="All">Semester: All</option>
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
          <select
            value={regulation}
            onChange={(e) => setRegulation(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {REGULATIONS.map((r) => (
              <option key={r} value={r}>
                Regulation: {r}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={subjectQuery}
              onChange={(e) => setSubjectQuery(e.target.value)}
              placeholder="Filter by subject..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
              No study materials match your current filters.
            </div>
          ) : (
            filtered.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      {m.branch_code} • Sem {m.semester} • {m.regulation}
                    </span>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium">
                      {m.material_type}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold">{m.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">{m.description}</p>
                </div>
                {m.resource_url && (
                  <a
                    href={m.resource_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Open Official Resource <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
