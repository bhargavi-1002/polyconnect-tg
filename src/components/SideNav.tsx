'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Calculator, ClipboardCheck, Cpu, Home, Moon, ShieldCheck, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

export const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
  { href: '/estimator', label: 'Estimator', icon: Calculator },
  { href: '/privacy', label: 'Privacy', icon: ShieldCheck },
];

export function ThemeToggleButton({ showLabel = false }: { showLabel?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard next-themes hydration guard
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
        showLabel ? 'w-full px-3.5 justify-start text-sm font-medium' : 'min-w-[48px] px-2.5'
      )}
    >
      {mounted ? (
        isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />
      ) : (
        <Sun className="h-4 w-4 shrink-0 opacity-0" />
      )}
      {showLabel && mounted && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}

export function SideNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Tablet Side Navigation Rail (768px - 1023px) */}
      <aside
        aria-label="Tablet Navigation"
        className="hidden md:flex lg:hidden flex-col items-center justify-between w-20 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-5 px-2 fixed top-0 left-0 h-[100dvh] z-30"
      >
        <div className="flex flex-col items-center gap-6 w-full">
          <Link
            href="/"
            aria-label="SBTET Connect Home"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-700 dark:bg-indigo-600 text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Cpu className="h-5 w-5" />
          </Link>

          <nav className="flex flex-col items-center gap-2 w-full" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1 w-full min-h-[56px] rounded-xl px-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <ThemeToggleButton />
      </aside>

      {/* Desktop Sidebar (1024px+) */}
      <aside
        aria-label="Desktop Navigation"
        className="hidden lg:flex flex-col justify-between w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 fixed top-0 left-0 h-[100dvh] z-30"
      >
        <div className="space-y-7">
          <Link
            href="/"
            className="flex items-center gap-3 min-h-[48px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-700 dark:bg-indigo-600 text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
                SBTET Connect
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Telangana Polytechnic
              </p>
            </div>
          </Link>

          <nav className="space-y-1.5" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 min-h-[48px] rounded-xl px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <ThemeToggleButton showLabel />
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 px-1">
            Independent companion — not an official SBTET Telangana portal.
          </p>
        </div>
      </aside>
    </>
  );
}
