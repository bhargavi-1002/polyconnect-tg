import { ShieldCheck, Calculator, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export type InfoSourceType =
  | 'officially_verified'
  | 'calculated_estimate'
  | 'public_information';

const META: Record<
  InfoSourceType,
  { label: string; badgeClass: string }
> = {
  officially_verified: {
    label: 'Officially Verified',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  calculated_estimate: {
    label: 'Calculated Estimate',
    badgeClass:
      'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  public_information: {
    label: 'Public Information',
    badgeClass:
      'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  },
};

export function DataSourceBadge({
  source,
  className,
}: {
  source: InfoSourceType;
  className?: string;
}) {
  const info = META[source] || META.calculated_estimate;
  const Icon =
    source === 'officially_verified'
      ? ShieldCheck
      : source === 'public_information'
        ? Globe
        : Calculator;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
        info.badgeClass,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {info.label}
    </span>
  );
}
