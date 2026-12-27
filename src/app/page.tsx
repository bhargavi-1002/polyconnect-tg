import Link from 'next/link';
import { ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AttendanceRing } from '@/components/AttendanceRing';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-12">
        {/* Hero Section */}
        <section className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7EAF0] bg-white px-3 py-1 text-[11px] font-medium text-[#697386]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2457D6]" />
            SBTET Telangana Polytechnic Companion
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#172033] leading-[1.12]">
            Your Attendance, All in One Place.
          </h1>
          <p className="text-sm sm:text-base text-[#697386] max-w-lg mx-auto leading-relaxed">
            Check your Telangana Polytechnic attendance quickly using your student PIN.
          </p>
          <div className="pt-2">
            <Link
              href="/attendance"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] text-white text-sm font-semibold px-7 py-3.5 shadow-[0_6px_18px_rgba(36,87,214,0.22)] transition-all active:scale-[0.99]"
            >
              Check My Attendance
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Attendance Preview Illustration (Clearly Labeled Sample Demonstration) */}
        <section aria-label="Attendance Dashboard Preview" className="max-w-2xl mx-auto w-full">
          <div className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-7 shadow-[0_4px_20px_rgba(23,32,51,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7EAF0] pb-3.5">
              <span className="text-xs font-semibold text-[#172033]">
                Attendance Dashboard Preview
              </span>
              <span className="rounded-full bg-[#2457D6]/10 text-[#2457D6] px-2.5 py-0.5 text-[11px] font-semibold">
                Sample Preview — Demonstration Only
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <AttendanceRing percentage={82.5} size={124} />

              <div className="flex-1 w-full grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3">
                  <p className="text-[#697386]">Total Working Days</p>
                  <p className="text-base font-bold text-[#172033] mt-0.5">80</p>
                </div>
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-3">
                  <p className="text-[#697386]">Days Present</p>
                  <p className="text-base font-bold text-[#172033] mt-0.5">66</p>
                </div>
                <div className="col-span-2 rounded-xl border border-[#16A37B]/25 bg-[#16A37B]/5 p-3 flex items-center gap-2 text-[#16A37B] font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Sample Status: Meets 75% SBTET Threshold</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Independent Companion Notice */}
        <section
          id="about"
          className="max-w-2xl mx-auto w-full rounded-2xl border border-[#E7EAF0] bg-white p-5 flex items-start gap-3 text-xs text-[#697386]"
        >
          <ShieldCheck className="h-4 w-4 text-[#2457D6] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#172033]">Privacy &amp; Data Transparency</p>
            <p className="leading-relaxed">
              No login, phone number, or SBTET password is required. Live attendance is displayed
              only when an authorized SBTET or college data source is connected; otherwise, you
              can use our clearly labeled attendance calculator.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
