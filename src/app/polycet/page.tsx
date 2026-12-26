'use client';

import { useEffect, useState } from 'react';
import { Compass, ExternalLink, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { createClient } from '@/lib/supabase/client';
import type { DataSourceType } from '@/lib/local-store';
import { formatDate } from '@/lib/utils';

interface PolycetStage {
  id: string;
  stage: string;
  title: string;
  description: string;
  event_date: string | null;
  source_name: string;
  source_url: string;
  published_at: string;
  data_source: DataSourceType;
}

export default function PolycetPage() {
  const [stages, setStages] = useState<PolycetStage[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from('polycet_updates')
      .select('*')
      .order('stage', { ascending: true })
      .then(({ data }) => {
        if (data) setStages(data as PolycetStage[]);
      });
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Compass className="h-6 w-6 text-indigo-600" />
              TG POLYCET Admissions &amp; Counselling
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Step-by-step official TG POLYCET workflow from application to college reporting.
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href="https://polycet.sbtet.telangana.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3.5 py-2 text-xs font-semibold"
            >
              TG POLYCET Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://tgpolycet.nic.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold"
            >
              Counselling Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="space-y-4">
          {stages.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    {s.stage}
                  </span>
                  <DataSourceBadge source={s.data_source} />
                </div>
                <span className="text-xs text-slate-500">
                  Updated: {formatDate(s.published_at)}
                </span>
              </div>
              <h2 className="text-base font-bold">{s.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{s.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-500">
                  Schedule: <strong>{s.event_date || 'Check Official Portal'}</strong> • Source:{' '}
                  {s.source_name}
                </span>
                <a
                  href={s.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                >
                  Open Official Link <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold mb-3">Certificate Verification Checklist</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
            {[
              'TG POLYCET Rank Card & Hall Ticket',
              'SSC / 10th Marks Memo',
              'Study Certificates (Class IV to X)',
              'Transfer Certificate (TC)',
              'Income / Caste / EWS Certificate (if applicable)',
              'Aadhaar Card & Passport-size Photographs',
            ].map((doc) => (
              <div key={doc} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{doc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
