import Link from 'next/link';
import { OFFICIAL_SBTET_URLS } from '@/lib/sbtet-services';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 py-6 px-4 sm:px-6 text-xs text-slate-500 bg-white/60 dark:bg-slate-950/60">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-center sm:text-left">
          SBTET Connect is an independent companion linking to official SBTET Telangana portals.
        </p>
        <div className="flex items-center gap-4 shrink-0">
          <a
            href={OFFICIAL_SBTET_URLS.home}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 transition-colors"
          >
            Official SBTET
          </a>
          <Link href="/privacy" className="hover:text-blue-600 transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-blue-600 transition-colors">
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
