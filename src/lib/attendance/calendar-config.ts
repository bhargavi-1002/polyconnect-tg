export type CalendarDayStatus =
  | 'Present'
  | 'Absent'
  | 'Half Day Present'
  | 'Holiday'
  | 'Weekend'
  | 'Error'
  | 'No record';

export interface CalendarStatusMeta {
  status: CalendarDayStatus;
  label: string;
  colorHex: string | null;
  swatchStyle: string;
  textClass: string;
}

export const CALENDAR_STATUS_CONFIG: Record<CalendarDayStatus, CalendarStatusMeta> = {
  Present: {
    status: 'Present',
    label: 'Present',
    colorHex: '#22c55e',
    swatchStyle: 'bg-[#22c55e]',
    textClass: 'text-[#16a34a] dark:text-[#22c55e]',
  },
  Absent: {
    status: 'Absent',
    label: 'Absent',
    colorHex: '#ef4444',
    swatchStyle: 'bg-[#ef4444]',
    textClass: 'text-[#dc2626] dark:text-[#ef4444]',
  },
  'Half Day Present': {
    status: 'Half Day Present',
    label: 'Half Day Present',
    colorHex: '#facc15',
    swatchStyle: 'bg-[#facc15]',
    textClass: 'text-[#ca8a04] dark:text-[#facc15]',
  },
  Holiday: {
    status: 'Holiday',
    label: 'Holiday',
    colorHex: '#3b82f6',
    swatchStyle: 'bg-[#3b82f6]',
    textClass: 'text-[#2563eb] dark:text-[#3b82f6]',
  },
  Weekend: {
    status: 'Weekend',
    label: 'Weekend',
    colorHex: '#9ca3af',
    swatchStyle: 'bg-[#9ca3af]',
    textClass: 'text-slate-600 dark:text-[#9ca3af]',
  },
  Error: {
    status: 'Error',
    label: 'Error in record',
    colorHex: '#d946ef',
    swatchStyle: 'bg-[#d946ef]',
    textClass: 'text-[#c026d3] dark:text-[#d946ef]',
  },
  'No record': {
    status: 'No record',
    label: 'No record or future date',
    colorHex: null,
    swatchStyle: 'border border-slate-300 dark:border-slate-700 bg-transparent',
    textClass: 'text-slate-500 dark:text-slate-400',
  },
};

export const CALENDAR_LEGEND_ORDER: CalendarDayStatus[] = [
  'Present',
  'Absent',
  'Half Day Present',
  'Holiday',
  'Weekend',
  'Error',
  'No record',
];
