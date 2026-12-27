'use client';

import Link from 'next/link';
import { Cpu } from 'lucide-react';
import { ThemeToggleButton } from './SideNav';

export function Header() {
  return (
    <header className="md:hidden sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
      <div className="px-4 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-700 dark:bg-indigo-600 text-white">
            <Cpu className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            SBTET Connect
          </span>
        </Link>

        <ThemeToggleButton />
      </div>
    </header>
  );
}
