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
  cellStyle: string;
  swatchStyle: string;
  textClass: string;
}

export const CALENDAR_STATUS_CONFIG: Record<CalendarDayStatus, CalendarStatusMeta> = {
  Present: {
    status: 'Present',
    label: 'Present',
    colorHex: '#4ade80',
    cellStyle: 'bg-[#4ade80] text-[#052e16] font-bold',
    swatchStyle: 'bg-[#4ade80]',
    textClass: 'text-emerald-600 dark:text-[#4ade80]',
  },
  Absent: {
    status: 'Absent',
    label: 'Absent',
    colorHex: '#fb7185',
    cellStyle: 'bg-[#fb7185] text-[#4c0519] font-bold',
    swatchStyle: 'bg-[#fb7185]',
    textClass: 'text-rose-600 dark:text-[#fb7185]',
  },
  'Half Day Present': {
    status: 'Half Day Present',
    label: 'Half Day',
    colorHex: '#fcd34d',
    cellStyle: 'bg-[#fcd34d] text-[#451a03] font-bold',
    swatchStyle: 'bg-[#fcd34d]',
    textClass: 'text-amber-600 dark:text-[#fcd34d]',
  },
  Holiday: {
    status: 'Holiday',
    label: 'Holiday',
    colorHex: '#60a5fa',
    cellStyle: 'bg-[#60a5fa] text-[#082f49] font-bold',
    swatchStyle: 'bg-[#60a5fa]',
    textClass: 'text-blue-600 dark:text-[#60a5fa]',
  },
  Weekend: {
    status: 'Weekend',
    label: 'Weekend',
    colorHex: '#334155',
    cellStyle: 'bg-[#334155] text-slate-50 font-semibold',
    swatchStyle: 'bg-[#334155]',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
  Error: {
    status: 'Error',
    label: 'Error in record',
    colorHex: '#c084fc',
    cellStyle: 'bg-[#c084fc] text-[#3b0764] font-bold',
    swatchStyle: 'bg-[#c084fc]',
    textClass: 'text-purple-600 dark:text-[#c084fc]',
  },
  'No record': {
    status: 'No record',
    label: 'No record',
    colorHex: null,
    cellStyle: 'bg-transparent text-slate-400/60 dark:text-slate-600 font-medium',
    swatchStyle: 'bg-slate-200 dark:bg-slate-800',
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
