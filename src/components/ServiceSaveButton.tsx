'use client';

import { Bookmark } from 'lucide-react';
import { useSavedServices } from './SavedServicesProvider';
import { cn } from '@/lib/utils';

export function ServiceSaveButton({ slug, title }: { slug: string; title: string }) {
  const { isSaved, toggleSaved } = useSavedServices();
  const saved = isSaved(slug);

  return (
    <button
      type="button"
      onClick={() => toggleSaved(slug, title)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95',
        saved
          ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
      )}
    >
      <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
      {saved ? 'Saved' : 'Save Service'}
    </button>
  );
}
