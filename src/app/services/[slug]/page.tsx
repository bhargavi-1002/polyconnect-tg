import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, CheckCircle2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ServiceIcon } from '@/components/ServiceIcon';
import { ServiceSaveButton } from '@/components/ServiceSaveButton';
import { getServiceBySlug, SBTET_SERVICES } from '@/lib/sbtet-services';

export function generateStaticParams() {
  return SBTET_SERVICES.map((s) => ({ slug: s.slug }));
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Back Navigation */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all services
        </Link>

        {/* Main Service Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <ServiceIcon name={service.icon} className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {service.title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">External Official SBTET Service</p>
              </div>
            </div>

            <ServiceSaveButton slug={service.slug} title={service.title} />
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {service.explanation}
          </p>

          {/* Primary Official Destination Link */}
          <div>
            <a
              href={service.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-3 transition-all active:scale-[0.99] w-full sm:w-auto"
            >
              {service.primaryLabel}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          {/* Required Information / Instructions */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Required Information &amp; Instructions
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {service.requiredInfo.map((info) => (
                <li key={info} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>{info}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Secondary Links */}
          {service.secondaryLinks.length > 0 && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Helpful Links
              </h2>
              <div className="flex flex-wrap gap-2">
                {service.secondaryLinks.map((sec) => (
                  <a
                    key={sec.label}
                    href={sec.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-400 transition-colors"
                  >
                    {sec.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
