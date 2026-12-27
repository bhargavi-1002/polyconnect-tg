import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#172033]">Privacy Policy — SBTET Connect</h1>
          <p className="text-sm text-[#697386] leading-relaxed">
            SBTET Connect treats student PINs strictly as lookup identifiers, not authentication.
            We never collect SBTET passwords, never expose PINs in URLs or server logs, and
            perform attendance calculations locally in your browser.
          </p>
          <Link href="/" className="inline-block text-xs font-semibold text-[#2457D6] hover:underline">
            ← Back to Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
