'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Home,
  Award,
  CheckSquare,
  Bell,
  LayoutGrid,
  Search,
  Cpu,
  Shield,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const PRIMARY_NAV = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/results', label: 'Results', icon: Award },
  { href: '/attendance', label: 'Attendance', icon: CheckSquare },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/more', label: 'More', icon: LayoutGrid },
];

const MORE_ROUTES = [
  '/more',
  '/backlogs',
  '/examinations',
  '/timetable',
  '/materials',
  '/calendar',
  '/documents',
  '/settings',
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || null);
        const { data: prof } = await supabase
          .from('student_profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        if (prof?.role === 'admin') setIsAdmin(true);
      }
    }
    loadUser();
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserEmail(null);
    setIsAdmin(false);
    router.refresh();
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  function isNavActive(href: string) {
    if (href === '/') return pathname === '/' || pathname === '/dashboard';
    if (href === '/more') return MORE_ROUTES.some((r) => pathname.startsWith(r));
    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070b14] overflow-x-hidden">
      {/* Compact Collapsible Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:fixed md:inset-y-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 px-3 py-4 transition-all duration-200',
          collapsed ? 'md:w-20' : 'md:w-60'
        )}
      >
        <div className="flex h-full flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2 py-2">
              <Link href="/" className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs">
                  <Cpu className="h-5 w-5" />
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                      POLYCONNECT TG
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Polytechnic Companion
                    </p>
                  </div>
                )}
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <nav className="space-y-1 px-1" aria-label="Primary Navigation">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      collapsed && 'justify-center px-2',
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}

              {isAdmin && (
                <Link
                  href="/admin"
                  title={collapsed ? 'Admin' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium mt-3 border border-indigo-200 dark:border-indigo-900',
                    collapsed && 'justify-center px-2',
                    pathname.startsWith('/admin')
                      ? 'bg-indigo-600 text-white'
                      : 'text-indigo-700 dark:text-indigo-300'
                  )}
                >
                  <Shield className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>Admin</span>}
                </Link>
              )}
            </nav>
          </div>

          {!collapsed && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 px-2 space-y-2">
              {userEmail ? (
                <>
                  <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  No-login mode active. Data stays on your device.
                </p>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          collapsed ? 'md:pl-20' : 'md:pl-60'
        )}
      >
        <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur px-4 sm:px-6 py-2.5">
          <div className="flex items-center justify-between gap-3 max-w-6xl mx-auto">
            <Link href="/" className="md:hidden flex items-center gap-2 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <Cpu className="h-4 w-4" />
              </div>
              <span className="font-bold text-sm tracking-tight">POLYCONNECT TG</span>
            </Link>

            <form onSubmit={handleSearch} className="relative flex-1 max-w-md min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search circulars, subjects, materials..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </form>

            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Exact 5 Destinations) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
