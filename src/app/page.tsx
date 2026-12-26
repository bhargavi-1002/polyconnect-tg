import Link from 'next/link';
import { CheckSquare, ArrowRight, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-10">
        {/* Hero Section */}
        <section className="text-center max-w-xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7EAF0] bg-white px-3 py-1 text-[11px] font-medium text-[#697386]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2457D6]" />
            Telangana Polytechnic Companion
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#172033]">
            Your Diploma Journey, Simplified.
          </h1>
          <p className="text-sm sm:text-base text-[#697386] leading-relaxed">
            Check your Polytechnic attendance and stay exam-ready in one simple place.
          </p>
        </section>

        {/* Primary Feature Card: Attendance */}
        <section aria-label="Primary Service" className="max-w-lg mx-auto w-full">
          <Link
            href="/attendance"
            className="group block rounded-2xl border border-[#E7EAF0] bg-white p-7 shadow-[0_1px_2px_rgba(23,32,51,0.04)] hover:border-[#2457D6]/40 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(23,32,51,0.06)] transition-all duration-150"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#2457D6]/10 text-[#2457D6] flex items-center justify-center shrink-0">
                <CheckSquare className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#16A37B]/10 text-[#16A37B] px-2.5 py-0.5 text-[11px] font-semibold">
                Primary Service
              </span>
            </div>

            <div className="mt-5 space-y-1.5">
              <h2 className="text-xl font-semibold text-[#172033]">Attendance</h2>
              <p className="text-sm text-[#697386]">
                Check your Polytechnic attendance using your PIN.
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2457D6] group-hover:bg-[#1e49b8] text-white text-sm font-semibold px-5 py-2.5 transition-colors">
              Check Attendance
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </section>

        {/* About & Privacy Notice */}
        <section
          id="about"
          className="max-w-lg mx-auto w-full rounded-2xl border border-[#E7EAF0] bg-white p-5 flex items-start gap-3 text-xs text-[#697386]"
        >
          <ShieldCheck className="h-4 w-4 text-[#2457D6] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#172033]">About SBTET Connect</p>
            <p className="leading-relaxed">
              SBTET Connect is an independent attendance companion for Telangana Polytechnic
              students. No registration or official SBTET password is required.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
