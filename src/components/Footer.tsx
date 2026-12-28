import Link from 'next/link';
import { FooterSignature } from './FooterSignature';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 px-4 sm:px-6 text-xs text-slate-600 dark:text-slate-400">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 md:gap-4">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
          <Link href="/#about" className="py-0.5 hover:text-slate-900 dark:hover:text-white transition-colors">
            About
          </Link>
          <Link href="/privacy" className="py-0.5 hover:text-slate-900 dark:hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/privacy#contact" className="py-0.5 hover:text-slate-900 dark:hover:text-white transition-colors">
            Support
          </Link>
        </div>

        <FooterSignature />

        <p className="text-center md:text-right text-[11px] text-slate-500 dark:text-slate-400">
          Not an official SBTET Telangana portal &bull; &copy; {new Date().getFullYear()} My Attendance
        </p>
      </div>
    </footer>
  );
}
