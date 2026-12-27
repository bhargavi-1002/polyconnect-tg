import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 px-4 sm:px-6 text-xs text-slate-600 dark:text-slate-400">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
          <Link href="/#about" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/estimator" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            What-If Estimator
          </Link>
          <Link href="/privacy#contact" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Support
          </Link>
        </div>
        <p className="text-center sm:text-right">
          Independent companion — not an official SBTET Telangana portal. &copy;{' '}
          {new Date().getFullYear()} SBTET Connect.
        </p>
      </div>
    </footer>
  );
}
