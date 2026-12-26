import { ShieldCheck, UserCheck, Globe } from 'lucide-react';
import type { DataSourceType } from '@/lib/local-store';
import { cn } from '@/lib/utils';

const META: Record<
  DataSourceType,
  { label: string; description: string; badgeClass: string }
> = {
  institution_verified: {
    label: 'Officially Verified',
    description: 'Retrieved from an authorized SBTET or institutional source.',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  student_provided: {
    label: 'Student Provided',
    description: 'Entered or saved locally by the student.',
    badgeClass:
      'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  public_information: {
    label: 'Public Information',
    description: 'From publicly available SBTET / TG POLYCET circulars.',
    badgeClass:
      'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  },
};

export function DataSourceBadge({
  source,
  className,
}: {
  source: DataSourceType;
  className?: string;
}) {
  const info = META[source] || META.student_provided;
  const Icon =
    source === 'institution_verified'
      ? ShieldCheck
      : source === 'public_information'
        ? Globe
        : UserCheck;

  return (
    <span
      title={info.description}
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
