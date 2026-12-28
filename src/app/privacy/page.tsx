import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main
        id="main-content"
        className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-page-enter"
      >
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">
            Privacy Policy — My Attendance
          </h1>

          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Lookup-only PIN handling:</strong> My Attendance treats your Polytechnic PIN
              strictly as a lookup identifier. We never ask for or store SBTET passwords, phone
              numbers, or account logins, and we never place your PIN in page URLs.
            </p>
            <p>
              <strong>No caching of attendance data:</strong> API responses use{' '}
              <code>Cache-Control: private, no-store</code>, and the offline PWA service worker
              explicitly bypasses <code>/api/</code> routes so your attendance records are never
              stored in public or offline caches.
            </p>
            <p>
              <strong>Opt-in &ldquo;Remember my PIN&rdquo;:</strong> If you choose to save your
              PIN, it stays solely in local storage on this device and can be cleared anytime with
              one tap.
            </p>
            <p>
              <strong>Sharing privacy:</strong> When you share your attendance summary as text or an
              image, your PIN is hidden by default unless you choose to include it.
            </p>
          </div>

          <div
            id="contact"
            className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5"
          >
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Disclaimer &amp; Official Portal
            </p>
            <p>
              My Attendance is an independent companion and is not an official SBTET Telangana
              portal. For official records, visit{' '}
              <a
                href="https://sbtet.telangana.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-700 dark:text-indigo-400 hover:underline font-medium"
              >
                sbtet.telangana.gov.in
              </a>
              .
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
