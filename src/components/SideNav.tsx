'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator, ClipboardCheck, Cpu, Home, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
  { href: '/estimator', label: 'Estimator', icon: Calculator },
  { href: '/privacy', label: 'Privacy', icon: ShieldCheck },
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Tablet Side Navigation Rail (768px - 1023px) */}
      <aside
        aria-label="Tablet Navigation"
        className="hidden md:flex lg:hidden flex-col items-center justify-between w-20 shrink-0 bg-[#12121a] py-6 px-2 sticky top-0 h-screen"
      >
        <div className="flex flex-col items-center gap-6 w-full">
          <Link
            href="/"
            aria-label="SBTET Connect Home"
            className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#c8ff4d] text-[#0a0a0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff4d]"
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
                    'flex flex-col items-center justify-center gap-1 w-full min-h-[56px] rounded-[18px] px-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff4d]',
                    active
                      ? 'bg-[#7c5cff] text-white'
                      : 'text-[#9a9ab0] hover:bg-[#16161f] hover:text-white'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Desktop Sidebar (1024px+) */}
      <aside
        aria-label="Desktop Navigation"
        className="hidden lg:flex flex-col justify-between w-60 shrink-0 bg-[#12121a] p-5 sticky top-0 h-screen"
      >
        <div className="space-y-8">
          <Link
            href="/"
            className="flex items-center gap-3 min-h-[48px] rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff4d]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#c8ff4d] text-[#0a0a0f]">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-white">SBTET Connect</p>
              <p className="text-[11px] font-medium text-[#9a9ab0]">Telangana Polytechnic</p>
            </div>
          </Link>

          <nav className="space-y-2" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 min-h-[48px] rounded-[18px] px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff4d]',
                    active
                      ? 'bg-[#7c5cff] text-white'
                      : 'text-[#9a9ab0] hover:bg-[#16161f] hover:text-white'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <p className="text-[11px] leading-relaxed text-[#9a9ab0] px-1">
          Independent companion — not an official SBTET Telangana portal.
        </p>
      </aside>
    </>
  );
}
