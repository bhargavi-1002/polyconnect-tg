import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-[#E7EAF0] bg-white py-6 px-4 sm:px-6 text-xs text-[#697386]">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
          <Link href="/#about" className="hover:text-[#172033] transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-[#172033] transition-colors">
            Privacy Policy
          </Link>
          <a href="mailto:support@sbtetconnect.local" className="hover:text-[#172033] transition-colors">
            Contact
          </a>
        </div>
        <p className="text-center sm:text-right">
          Independent companion — not an official SBTET Telangana portal. &copy;{' '}
          {new Date().getFullYear()} SBTET Connect.
        </p>
      </div>
    </footer>
  );
}
