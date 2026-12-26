import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] py-12 px-4">
      <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-4">
        <h1 className="text-xl font-bold">Privacy Policy — SBTET Connect</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          SBTET Connect does not require login, does not collect student PINs or passwords, and
          links directly to official SBTET Telangana portals.
        </p>
        <Link href="/" className="inline-block text-xs font-semibold text-indigo-600 hover:underline">
          ← Back to SBTET Connect
        </Link>
      </div>
    </div>
  );
}
