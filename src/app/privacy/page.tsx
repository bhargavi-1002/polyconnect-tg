import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#f5f5f7]">
      <Header />
      <main
        id="main-content"
        className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12"
      >
        <div className="rounded-[32px] bg-[#16161f] p-7 sm:p-10 space-y-5">
          <h1 className="text-2xl font-extrabold text-white">Privacy Policy — SBTET Connect</h1>

          <div className="space-y-3 text-sm font-medium text-[#9a9ab0] leading-relaxed">
            <p>
              <strong className="text-white">Lookup-only PIN handling:</strong> SBTET Connect treats
              your Polytechnic PIN strictly as a lookup identifier. We never ask for or store SBTET
              passwords, phone numbers, or account logins, and we never place your PIN in page URLs.
            </p>
            <p>
              <strong className="text-white">No caching of attendance data:</strong> API responses
              use <code className="text-[#c8ff4d]">Cache-Control: private, no-store</code>, and the
              offline PWA service worker explicitly bypasses{' '}
              <code className="text-[#c8ff4d]">/api/</code> routes so your attendance records are
              never stored in public or offline caches.
            </p>
            <p>
              <strong className="text-white">Opt-in &ldquo;Remember my PIN&rdquo;:</strong> If you
              choose to save your PIN, it stays solely in local storage on this device and can be
              cleared anytime with one tap.
            </p>
            <p>
              <strong className="text-white">Sharing privacy:</strong> When you share your
              attendance summary as text or an image, your PIN is hidden by default unless you
              choose to include it.
            </p>
          </div>

          <div id="contact" className="pt-4 border-t border-[#222230] text-xs text-[#9a9ab0] space-y-1.5">
            <p className="font-bold text-white">Disclaimer &amp; Official Portal</p>
            <p>
              SBTET Connect is an independent companion and is not an official SBTET Telangana
              portal. For official records, visit{' '}
              <a
                href="https://sbtet.telangana.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#c8ff4d] hover:underline font-bold"
              >
                sbtet.telangana.gov.in
              </a>
              .
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center text-xs font-bold text-[#c8ff4d] hover:underline"
          >
            ← Back to Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
