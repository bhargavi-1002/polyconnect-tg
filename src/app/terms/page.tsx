import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-4">
        <h1 className="text-2xl font-bold">Terms of Service — POLYCONNECT TG</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          POLYCONNECT TG is an independent student companion and is not an official SBTET
          Telangana or TG POLYCET government website.
        </p>
        <Link href="/" className="inline-block text-xs font-semibold text-indigo-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
