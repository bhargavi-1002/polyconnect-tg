import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-[#0a0a0f] py-6 px-4 sm:px-6 lg:px-10 text-xs text-[#9a9ab0]">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
          <Link href="/#about" className="py-1 hover:text-white transition-colors">
            About
          </Link>
          <Link href="/estimator" className="py-1 hover:text-white transition-colors">
            Estimator
          </Link>
          <Link href="/privacy" className="py-1 hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/privacy#contact" className="py-1 hover:text-white transition-colors">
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
