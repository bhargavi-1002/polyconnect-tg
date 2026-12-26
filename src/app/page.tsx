import Link from 'next/link';
import { Award, CheckSquare, ArrowRight, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-12">
        {/* Hero Section */}
        <section className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#172033]">
            Your Diploma Journey, Simplified.
          </h1>
          <p className="text-sm sm:text-base text-[#697386] leading-relaxed">
            Everything you need to stay updated with your diploma results and attendance, in one
            simple place.
          </p>
        </section>

        {/* Two Primary Service Cards */}
        <section aria-label="Primary Services" className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Results Card */}
          <Link
            href="/results"
            className="group rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,32,51,0.04)] hover:border-[#2457D6]/40 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(23,32,51,0.06)] transition-all duration-150 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-[#2457D6]/10 text-[#2457D6] flex items-center justify-center">
                <Award className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#172033]">Results</h2>
                <p className="text-sm text-[#697386]">
                  Check your diploma examination results.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457D6] group-hover:gap-2 transition-all">
              Check Results <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          {/* Attendance Card */}
          <Link
            href="/attendance"
            className="group rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,32,51,0.04)] hover:border-[#2457D6]/40 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(23,32,51,0.06)] transition-all duration-150 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-[#16A37B]/10 text-[#16A37B] flex items-center justify-center">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#172033]">Attendance</h2>
                <p className="text-sm text-[#697386]">
                  View or calculate your attendance.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457D6] group-hover:gap-2 transition-all">
              Check Attendance <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </section>

        {/* Transparent About & Data-Source Notice */}
        <section
          id="about"
          className="rounded-2xl border border-[#E7EAF0] bg-white p-5 flex items-start gap-3 text-xs text-[#697386]"
        >
          <ShieldCheck className="h-4 w-4 text-[#2457D6] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#172033]">About SBTET Connect</p>
            <p className="leading-relaxed">
              SBTET Connect is an independent student companion focused on Results and Attendance
              for Telangana Polytechnic students. No login or SBTET password is required, and
              calculated attendance estimates are always clearly separated from official SBTET
              records.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
