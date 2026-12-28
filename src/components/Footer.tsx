import Link from 'next/link';
import { FooterSignature } from './FooterSignature';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 pb-4 md:py-3.5 px-4 sm:px-6 text-xs text-slate-600 dark:text-slate-400">
      <div className="max-w-5xl mx-auto space-y-2">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <Link href="/#about" className="py-1 hover:text-slate-900 dark:hover:text-white transition-colors">
              About
            </Link>
            <Link href="/privacy" className="py-1 hover:text-slate-900 dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/privacy#contact" className="py-1 hover:text-slate-900 dark:hover:text-white transition-colors">
              Support
            </Link>
          </div>
          <p className="text-center sm:text-right">
            Independent companion — not an official SBTET Telangana portal. &copy;{' '}
            {new Date().getFullYear()} My Attendance.
          </p>
        </div>

        <FooterSignature />
      </div>
    </footer>
  );
}
