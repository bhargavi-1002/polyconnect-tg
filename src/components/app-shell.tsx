'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Home,
  LayoutDashboard,
  Award,
  CheckSquare,
  AlertCircle,
  Compass,
  Bell,
  FileSpreadsheet,
  BookOpen,
  FolderLock,
  Settings,
  Shield,
  Search,
  Menu,
  X,
  LogOut,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/results', label: 'SBTET Results', icon: Award },
  { href: '/attendance', label: 'Attendance', icon: CheckSquare },
  { href: '/backlogs', label: 'Backlog Tracker', icon: AlertCircle },
  { href: '/polycet', label: 'TG POLYCET', icon: Compass },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/examinations', label: 'Hall Tickets & Exams', icon: FileSpreadsheet },
  { href: '/materials', label: 'Study Materials', icon: BookOpen },
  { href: '/documents', label: 'Doc Locker (Sync)', icon: FolderLock },
  { href: '/settings', label: 'Local & Settings', icon: Settings },
];

const MOBILE_BOTTOM_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/results', label: 'Results', icon: Award },
  { href: '/attendance', label: 'Attendance', icon: CheckSquare },
  { href: '/polycet', label: 'POLYCET', icon: Compass },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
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
    setMobileOpen(false);
  }

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between px-2 py-2.5 mb-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  POLYCONNECT TG
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  SBTET &amp; POLYCET Hub
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isCompact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="space-y-0.5 px-1" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCompact ? item.label : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isCompact && 'justify-center px-2',
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              title={isCompact ? 'Admin Console' : undefined}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium mt-2 border border-violet-200 dark:border-violet-900',
                isCompact && 'justify-center px-2',
                pathname.startsWith('/admin')
                  ? 'bg-violet-600 text-white'
                  : 'text-violet-700 dark:text-violet-300'
              )}
            >
              <Shield className="h-4 w-4 shrink-0" />
              {!isCompact && <span>Admin Console</span>}
            </Link>
          )}
        </nav>
      </div>

      {!isCompact && (
        <div className="border-t border-slate-200 dark:border-slate-800 pt-3 mt-4 px-2">
          {userEmail ? (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500 truncate px-2">Synced: {userEmail}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500 px-1">
                No-Login Mode Active (saved on device)
              </p>
              <Link
                href="/login"
                className="flex items-center justify-center w-full rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-xs font-semibold py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                Optional Cloud Sync Sign In
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070b14] overflow-x-hidden">
      {/* Collapsible Desktop / Tablet Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 px-3 py-4 overflow-y-auto transition-all duration-200',
          collapsed ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-950 h-full p-4 overflow-y-auto shadow-xl pb-20">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur px-3 sm:px-6 py-2.5">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0"
              >
                <Menu className="h-5 w-5" />
              </button>
              <form onSubmit={handleSearch} className="relative flex-1 min-w-0">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search SBTET, POLYCET, materials..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </form>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggle />
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center"
              >
                <Bell className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
                  active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            <Menu className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
