'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { SBTET_SERVICES } from '@/lib/sbtet-services';
import { ServiceIcon } from './ServiceIcon';
import { cn } from '@/lib/utils';

export function ServiceSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return SBTET_SERVICES.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.shortDesc.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  function handleSelect(slug: string) {
    setOpen(false);
    setQuery('');
    router.push(`/services/${slug}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || matches.length === 0) {
      if (e.key === 'Escape') setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = matches[activeIndex] || matches[0];
      if (target) handleSelect(target.slug);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="relative max-w-xl mx-auto w-full">
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls="service-search-results"
          aria-label="Search SBTET services"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={handleKeyDown}
          placeholder="Search results, biometric attendance, hall ticket, C-24 syllabus..."
          className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
        />
      </div>

      {open && query.trim().length > 0 && (
        <div
          id="service-search-results"
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-40 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        >
          {matches.length === 0 ? (
            <div className="px-4 py-4 text-xs text-slate-500 text-center">
              No matching SBTET service found for &ldquo;{query.trim()}&rdquo;. Try searching
              Results, Attendance, Timetable, Syllabus, Hall Tickets, or Certificates.
            </div>
          ) : (
            matches.map((s, idx) => (
              <button
                key={s.slug}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(s.slug);
                }}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors',
                  idx === activeIndex
                    ? 'bg-blue-50 dark:bg-blue-950/50'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <ServiceIcon name={s.icon} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {s.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{s.shortDesc}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
