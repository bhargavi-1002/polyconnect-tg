'use client';

import Link from 'next/link';
import { Cpu } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { useSavedServices } from './SavedServicesProvider';

export function Header() {
  const { savedSlugs } = useSavedServices();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs">
            <Cpu className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
            SBTET Connect
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <Link
            href="/#services"
            className="rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Services
          </Link>
          <Link
            href="/#saved"
            className="rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Saved{savedSlugs.length > 0 ? ` (${savedSlugs.length})` : ''}
          </Link>
          <Link
            href="/#notifications"
            className="hidden sm:inline-block rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Notifications
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
