export type AttendanceStatusKey = 'safe' | 'condonation' | 'shortage';

export const ATTENDANCE_THRESHOLDS = {
  safeMinPct: 75,
  condonationMinPct: 65,
} as const;

export interface AttendanceStatusMeta {
  key: AttendanceStatusKey;
  label: string;
  ruleText: string;
  badgeClass: string;
  textClass: string;
  barClass: string;
  ringStroke: string;
}

export function getAttendanceStatus(percentage: number): AttendanceStatusMeta {
  if (percentage >= ATTENDANCE_THRESHOLDS.safeMinPct) {
    return {
      key: 'safe',
      label: 'Eligible',
      ruleText: `${ATTENDANCE_THRESHOLDS.safeMinPct}% and above`,
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      barClass: 'bg-emerald-500',
      ringStroke: '#10B981',
    };
  }

  if (percentage >= ATTENDANCE_THRESHOLDS.condonationMinPct) {
    return {
      key: 'condonation',
      label: 'Condonation only',
      ruleText: `${ATTENDANCE_THRESHOLDS.condonationMinPct}% to below ${ATTENDANCE_THRESHOLDS.safeMinPct}% (medical grounds with a fee)`,
      badgeClass:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      textClass: 'text-amber-600 dark:text-amber-400',
      barClass: 'bg-amber-500',
      ringStroke: '#F59E0B',
    };
  }

  return {
    key: 'shortage',
    label: 'Not eligible',
    ruleText: `Below ${ATTENDANCE_THRESHOLDS.condonationMinPct}%`,
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    textClass: 'text-rose-600 dark:text-rose-400',
    barClass: 'bg-rose-500',
    ringStroke: '#F43F5E',
  };
}
