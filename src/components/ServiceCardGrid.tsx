'use client';

import Link from 'next/link';
import { Bookmark, ChevronRight } from 'lucide-react';
import { SBTET_SERVICES } from '@/lib/sbtet-services';
import { ServiceIcon } from './ServiceIcon';
import { useSavedServices } from './SavedServicesProvider';
import { cn } from '@/lib/utils';

export function ServiceCardGrid() {
  const { savedSlugs, isSaved, toggleSaved } = useSavedServices();
  const savedItems = SBTET_SERVICES.filter((s) => savedSlugs.includes(s.slug));

  return (
    <div className="space-y-8">
      {/* Saved Services (Only shown when student saves at least 1 service) */}
      {savedItems.length > 0 && (
        <section id="saved" className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Saved Services
          </h2>
          <div className="flex flex-wrap gap-2">
            {savedItems.map((s) => (
              <Link
                key={s.slug}
                href={`/services/${s.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 transition-colors"
              >
                <ServiceIcon name={s.icon} className="h-3.5 w-3.5" />
                {s.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6 Primary Service Cards (2-col on mobile, 3-col on desktop) */}
      <section id="services" aria-label="Primary SBTET Services">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {SBTET_SERVICES.map((service) => {
            const saved = isSaved(service.slug);
            return (
              <div
                key={service.slug}
                className="group relative rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150 flex flex-col"
              >
                <Link
                  href={`/services/${service.slug}`}
                  className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <ServiceIcon name={service.icon} className="h-5 w-5" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                        {service.title}
                      </h2>
                      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {service.shortDesc}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => toggleSaved(service.slug, service.title)}
                  aria-label={saved ? `Remove ${service.title} from saved` : `Save ${service.title}`}
                  className={cn(
                    'absolute top-3.5 right-3.5 p-1.5 rounded-lg transition-colors active:scale-95',
                    saved
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
