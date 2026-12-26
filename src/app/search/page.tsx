'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { createClient } from '@/lib/supabase/client';

function SearchContent() {
  const params = useSearchParams();
  const query = (params.get('q') || '').trim();
  const [notifs, setNotifs] = useState<Array<{ id: string; title: string; source_name: string }>>([]);
  const [materials, setMaterials] = useState<Array<{ id: string; title: string; branch_code: string }>>([]);

  useEffect(() => {
    if (!query) return;
    const supabase = createClient();
    supabase
      .from('notifications')
      .select('id, title, source_name')
      .neq('category', 'POLYCET Counselling')
      .ilike('title', `%${query}%`)
      .limit(10)
      .then(({ data }) => setNotifs(data || []));

    supabase
      .from('study_materials')
      .select('id, title, branch_code')
      .ilike('title', `%${query}%`)
      .limit(10)
      .then(({ data }) => setMaterials(data || []));
  }, [query]);

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Search className="h-6 w-6 text-indigo-600" />
            Academic Search
          </h1>
          <p className="text-xs text-slate-500">
            {query ? `Results for "${query}"` : 'Enter a query in the top search bar.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold mb-3">Notifications ({notifs.length})</h2>
          {notifs.length === 0 ? (
            <p className="text-xs text-slate-500">No matching notifications.</p>
          ) : (
            notifs.map((n) => (
              <div key={n.id} className="py-2 border-b last:border-0 border-slate-100 dark:border-slate-800 text-xs flex justify-between">
                <span>{n.title} — {n.source_name}</span>
                <Link href="/notifications" className="text-indigo-600 hover:underline">Open</Link>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold mb-3">Study Materials ({materials.length})</h2>
          {materials.length === 0 ? (
            <p className="text-xs text-slate-500">No matching study materials.</p>
          ) : (
            materials.map((m) => (
              <div key={m.id} className="py-2 border-b last:border-0 border-slate-100 dark:border-slate-800 text-xs flex justify-between">
                <span>{m.title} ({m.branch_code})</span>
                <Link href="/materials" className="text-indigo-600 hover:underline">Open</Link>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-[#070b14]" />}>
      <SearchContent />
    </Suspense>
  );
}
