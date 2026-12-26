import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-4">
        <h1 className="text-2xl font-bold">Privacy Policy — POLYCONNECT TG</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          POLYCONNECT TG follows a No-Login-First design. Attendance, SBTET result calculations,
          and preferences are stored locally in your browser unless you opt into Cloud Sync.
        </p>
        <ul className="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
          <li>Student PINs are never exposed in URLs, server logs, or analytics.</li>
          <li>We never store SBTET or college portal passwords.</li>
          <li>You can clear all locally stored data anytime in Settings.</li>
        </ul>
        <Link href="/" className="inline-block text-xs font-semibold text-indigo-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
