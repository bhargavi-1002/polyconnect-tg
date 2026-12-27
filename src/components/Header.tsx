'use client';

import Link from 'next/link';
import { Cpu } from 'lucide-react';

export function Header() {
  return (
    <header className="md:hidden sticky top-0 z-30 bg-[#0a0a0f]/95 backdrop-blur-md">
      <div className="px-4 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff4d] rounded-xl"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#c8ff4d] text-[#0a0a0f]">
            <Cpu className="h-4 w-4" />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-white">SBTET Connect</span>
        </Link>
      </div>
    </header>
  );
}
