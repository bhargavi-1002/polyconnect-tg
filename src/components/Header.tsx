'use client';

import Link from 'next/link';
import { ThemeToggleButton } from './SideNav';
import { BrandLogo } from './BrandLogo';

export function Header() {
  return (
    <header className="md:hidden sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
      <div className="px-4 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg"
        >
          <BrandLogo className="h-9 w-9 shrink-0 shadow-sm rounded-xl" />
          <div className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              My Attendance
            </span>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
              For Telangana Polytechnic students
            </span>
          </div>
        </Link>

        <ThemeToggleButton />
      </div>
    </header>
  );
}
