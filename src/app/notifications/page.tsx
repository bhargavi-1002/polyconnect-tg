'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bell, Bookmark, Check, ExternalLink, Search } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { DataSourceBadge } from '@/components/data-source-badge';
import { createClient } from '@/lib/supabase/client';
import { localStore, type DataSourceType } from '@/lib/local-store';
import { formatDate } from '@/lib/utils';

interface NotificationRow {
  id: string;
  title: string;
  summary: string;
  category: string;
  source_name: string;
  source_url: string;
  published_at: string;
  data_source: DataSourceType;
}

const CATEGORIES = [
  'All',
  'Results Announcements',
  'Examination Notifications',
  'Fee Payment Deadlines',
  'Revaluation Notifications',
  'Important Deadlines',
  'Academic Circulars',
];

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setBookmarks(localStore.getBookmarks());
    setReadIds(localStore.getReadNotifs());
    const supabase = createClient();
    supabase
      .from('notifications')
      .select('*')
      .neq('category', 'POLYCET Counselling')
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .then(({ data }) => {
        setItems((data as NotificationRow[]) || []);
        setLoading(false);
      });
  }, []);

  function toggleBookmark(id: string) {
    const next = bookmarks.includes(id)
      ? bookmarks.filter((b) => b !== id)
      : [...bookmarks, id];
    setBookmarks(next);
    localStore.setBookmarks(next);
  }

  function toggleRead(id: string) {
    const next = readIds.includes(id) ? readIds.filter((r) => r !== id) : [...readIds, id];
    setReadIds(next);
    localStore.setReadNotifs(next);
  }

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (category !== 'All' && n.category !== category) return false;
      if (onlyBookmarked && !bookmarks.includes(n.id)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.source_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, category, search, onlyBookmarked, bookmarks]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Bell className="h-6 w-6 text-indigo-600" />
              SBTET Notifications
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Verified Polytechnic circulars, exam dates, fee deadlines, and revaluation notices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              onlyBookmarked
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
            }`}
          >
            Bookmarked ({bookmarks.length})
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SBTET notifications..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500">Loading announcements...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
            No announcements match your filter. Check the official SBTET Telangana portal for live
            updates.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => {
              const isRead = readIds.includes(n.id);
              const isBookmarked = bookmarks.includes(n.id);
              return (
                <div
                  key={n.id}
                  className={`rounded-2xl border p-5 ${
                    isRead
                      ? 'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/60 dark:bg-slate-900/50'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                        {n.category}
                      </span>
                      <DataSourceBadge source={n.data_source} />
                    </div>
                    <span className="text-xs text-slate-500">{formatDate(n.published_at)}</span>
                  </div>
                  <h2 className="text-base font-bold">{n.title}</h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.summary}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs text-slate-500">Source: {n.source_name}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" /> {isRead ? 'Read' : 'Mark Read'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(n.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                          isBookmarked
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" /> {isBookmarked ? 'Saved' : 'Save'}
                      </button>
                      <a
                        href={n.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1 text-xs font-semibold"
                      >
                        Official Link <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
