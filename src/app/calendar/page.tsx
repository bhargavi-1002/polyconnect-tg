'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';

interface ExamItem {
  id: string;
  title: string;
  subject_name: string;
  exam_date: string;
  exam_time: string;
}

export default function CalendarPage() {
  const [exams, setExams] = useState<ExamItem[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from('examinations')
      .select('id, title, subject_name, exam_date, exam_time')
      .order('exam_date', { ascending: true })
      .limit(20)
      .then(({ data }) => {
        setExams((data as ExamItem[]) || []);
      });
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CalendarDays className="h-6 w-6 text-indigo-600" />
              Academic Calendar
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Upcoming SBTET examination dates and academic milestones.
            </p>
          </div>
          <a
            href="https://sbtet.telangana.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
          >
            Official SBTET Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          {exams.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              No verified academic calendar events published yet. Check the official SBTET website
              for semester almanacs.
            </p>
          ) : (
            <div className="space-y-3">
              {exams.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                >
                  <p className="font-semibold text-sm">{ex.title}</p>
                  <p className="text-slate-500 mt-0.5">
                    {formatDate(ex.exam_date)} • {ex.exam_time}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
