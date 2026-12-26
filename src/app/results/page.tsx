'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  Search,
  Loader2,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import type {
  ExamType,
  ResultLookupResponse,
  SbtetScheme,
} from '@/lib/results/types';

export default function ResultsPage() {
  const [pin, setPin] = useState('');
  const [scheme, setScheme] = useState<SbtetScheme>('C-24');
  const [semester, setSemester] = useState('Semester 1');
  const [examType, setExamType] = useState<ExamType>('Regular');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ResultLookupResponse | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResponse(null);
    try {
      const res = await fetch('/api/results/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, scheme, semester, examType }),
      });
      const data: ResultLookupResponse = await res.json();
      setResponse(data);
    } catch {
      setResponse({
        state: 'server_error',
        message: 'Network error while checking results. Please try again.',
        officialPortalUrl: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      <Header />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#697386] hover:text-[#2457D6] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <section className="rounded-2xl border border-[#E7EAF0] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] space-y-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#172033]">
              Diploma Examination Results
            </h1>
            <p className="text-xs sm:text-sm text-[#697386] mt-1">
              Enter your Polytechnic PIN and select your scheme and semester to check available
              results.
            </p>
          </div>

          <form onSubmit={handleLookup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="res-pin" className="block text-xs font-medium text-[#172033] mb-1">
                  Student PIN
                </label>
                <input
                  id="res-pin"
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="24001-CS-001"
                  autoComplete="off"
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#2457D6]/30"
                />
              </div>

              <div>
                <label htmlFor="res-scheme" className="block text-xs font-medium text-[#172033] mb-1">
                  Scheme
                </label>
                <select
                  id="res-scheme"
                  value={scheme}
                  onChange={(e) => setScheme(e.target.value as SbtetScheme)}
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                >
                  <option value="C-24">C-24</option>
                  <option value="C-21">C-21</option>
                  <option value="C-18">C-18</option>
                </select>
              </div>

              <div>
                <label htmlFor="res-sem" className="block text-xs font-medium text-[#172033] mb-1">
                  Semester
                </label>
                <select
                  id="res-sem"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                >
                  {[
                    'Semester 1',
                    'Semester 2',
                    'Semester 3',
                    'Semester 4',
                    'Semester 5',
                    'Semester 6',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="res-type" className="block text-xs font-medium text-[#172033] mb-1">
                  Examination Type
                </label>
                <select
                  id="res-type"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value as ExamType)}
                  className="w-full rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] px-3 py-2.5 text-sm"
                >
                  <option value="Regular">Regular</option>
                  <option value="Supplementary">Supplementary</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457D6] hover:bg-[#1e49b8] disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 transition-colors w-full sm:w-auto"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Check Results
            </button>
          </form>

          {/* States */}
          {loading && (
            <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-6 animate-pulse text-xs text-[#697386]">
              Checking authorized result records...
            </div>
          )}

          {response && (response.state === 'invalid_pin' || response.state === 'server_error') && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-start gap-2">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{response.message}</span>
            </div>
          )}

          {response &&
            (response.state === 'source_unavailable' ||
              response.state === 'not_found' ||
              response.state === 'not_published' ||
              response.state === 'withheld' ||
              response.state === 'incomplete') && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[#172033] leading-relaxed">{response.message}</p>
                </div>
                <a
                  href={response.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2457D6] text-white px-4 py-2 font-semibold"
                >
                  Open Official SBTET Student Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

          {response && response.state === 'found' && response.record && (
            <div className="space-y-4 pt-2">
              <div className="rounded-xl border border-[#E7EAF0] bg-[#F7F8FC] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#697386]">
                    PIN: <strong className="font-mono text-[#172033]">{response.record.pin}</strong>{' '}
                    • {response.record.scheme} • {response.record.semester} (
                    {response.record.examType})
                  </p>
                  <p className="text-sm font-bold text-[#172033] mt-0.5">
                    {response.record.examTitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16A37B]/10 text-[#16A37B] px-3 py-1 text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {response.record.overallStatus}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E7EAF0]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8FC] border-b border-[#E7EAF0] text-[#697386]">
                    <tr>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Subject</th>
                      <th className="py-2.5 px-3">Marks</th>
                      <th className="py-2.5 px-3">Grade</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EAF0]">
                    {response.record.subjects.map((sub) => (
                      <tr key={sub.subjectCode}>
                        <td className="py-2.5 px-3 font-mono font-semibold">{sub.subjectCode}</td>
                        <td className="py-2.5 px-3">{sub.subjectName}</td>
                        <td className="py-2.5 px-3">
                          {sub.marksObtained !== null
                            ? `${sub.marksObtained}${sub.maxMarks ? ` / ${sub.maxMarks}` : ''}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3">{sub.grade ?? '—'}</td>
                        <td className="py-2.5 px-3 font-semibold">{sub.status ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-[#697386]">
                Source: {response.record.sourceTitle}
                {response.record.publishedDate ? ` • Published ${response.record.publishedDate}` : ''}
              </p>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
