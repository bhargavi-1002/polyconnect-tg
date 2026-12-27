import {
  ATTENDANCE_THRESHOLDS,
  getAttendanceStatus,
  type AttendanceStatusMeta,
} from './config.ts';

export interface AttendanceEstimate {
  valid: boolean;
  error?: string;
  workingDays: number;
  attendedDays: number;
  missedDays: number;
  targetPct: number;
  percentage: number;
  bracket: 'normal' | 'condonation' | 'detained';
  statusLabel: string;
  additionalDaysNeeded: number;
  canMissDays: number;
  ifMissNextDayPct: number;
  explanation: string;
}

export function calculateAttendanceEstimate(params: {
  workingDays: number;
  attendedDays: number;
  targetPct?: number;
}): AttendanceEstimate {
  const working = Number(params.workingDays);
  const attended = Number(params.attendedDays);
  const targetPct = Number(params.targetPct ?? ATTENDANCE_THRESHOLDS.safeMinPct);

  if (
    !Number.isFinite(working) ||
    !Number.isFinite(attended) ||
    !Number.isFinite(targetPct) ||
    working <= 0 ||
    attended < 0 ||
    targetPct <= 0 ||
    targetPct >= 100
  ) {
    return {
      valid: false,
      error: 'Enter valid whole numbers: total working days (> 0), attended days (≥ 0), and target (1–99%).',
      workingDays: 0,
      attendedDays: 0,
      missedDays: 0,
      targetPct,
      percentage: 0,
      bracket: 'detained',
      statusLabel: 'Invalid input',
      additionalDaysNeeded: 0,
      canMissDays: 0,
      ifMissNextDayPct: 0,
      explanation: '',
    };
  }

  if (attended > working) {
    return {
      valid: false,
      error: 'Days attended cannot exceed total working days.',
      workingDays: working,
      attendedDays: attended,
      missedDays: 0,
      targetPct,
      percentage: 0,
      bracket: 'detained',
      statusLabel: 'Invalid input',
      additionalDaysNeeded: 0,
      canMissDays: 0,
      ifMissNextDayPct: 0,
      explanation: '',
    };
  }

  const percentage = Number(((attended / working) * 100).toFixed(2));
  const missedDays = working - attended;
  const ifMissNextDayPct = Number(((attended / (working + 1)) * 100).toFixed(2));

  let bracket: 'normal' | 'condonation' | 'detained' = 'normal';
  let statusLabel = `Safe (≥ ${targetPct}%)`;

  if (percentage < ATTENDANCE_THRESHOLDS.condonationMinPct) {
    bracket = 'detained';
    statusLabel = `Shortage (< ${ATTENDANCE_THRESHOLDS.condonationMinPct}%)`;
  } else if (percentage < targetPct) {
    bracket = 'condonation';
    statusLabel = `Condonation (${ATTENDANCE_THRESHOLDS.condonationMinPct}% – ${(targetPct - 0.01).toFixed(2)}%)`;
  }

  const additionalDaysNeeded =
    percentage >= targetPct
      ? 0
      : Math.max(0, Math.ceil((targetPct * working - 100 * attended) / (100 - targetPct)));

  const canMissDays =
    percentage < targetPct
      ? 0
      : Math.max(0, Math.floor((100 * attended) / targetPct) - working);

  const explanation =
    percentage >= targetPct
      ? `You meet the ${targetPct}% target and can miss up to ${canMissDays} working day(s) while staying at or above ${targetPct}%. Missing the next 1 day would change your estimate to ${ifMissNextDayPct}%.`
      : `You need to attend the next ${additionalDaysNeeded} consecutive working day(s) without absence to reach ${targetPct}%. Missing the next 1 day would lower your estimate to ${ifMissNextDayPct}%.`;

  return {
    valid: true,
    workingDays: working,
    attendedDays: attended,
    missedDays,
    targetPct,
    percentage,
    bracket,
    statusLabel,
    additionalDaysNeeded,
    canMissDays,
    ifMissNextDayPct,
    explanation,
  };
}

export interface WhatIfProjection {
  valid: boolean;
  error?: string;
  currentPercentage: number;
  currentStatus: AttendanceStatusMeta;
  projectedTotalDays: number;
  projectedPresentDays: number;
  projectedPercentage: number;
  projectedStatus: AttendanceStatusMeta;
  daysNeededFor75: number;
  daysCanMissAt75: number;
}

/**
 * Computes current & projected attendance for the What-If Estimator.
 * Uses exact 75% formulas:
 * - daysNeeded = max(0, 3*T - 4*P)
 * - daysCanMiss = max(0, floor(P / 0.75 - T))
 */
export function calculateWhatIfProjection(params: {
  totalDays: number;
  presentDays: number;
  upcomingDays: number;
  plannedAttendDays: number;
}): WhatIfProjection {
  const T = Number(params.totalDays);
  const P = Number(params.presentDays);
  const U = Number(params.upcomingDays);
  const A = Number(params.plannedAttendDays);

  const fallbackStatus = getAttendanceStatus(0);

  if (
    !Number.isFinite(T) ||
    !Number.isFinite(P) ||
    !Number.isFinite(U) ||
    !Number.isFinite(A) ||
    T < 0 ||
    P < 0 ||
    U < 0 ||
    A < 0
  ) {
    return {
      valid: false,
      error: 'Values cannot be negative.',
      currentPercentage: 0,
      currentStatus: fallbackStatus,
      projectedTotalDays: 0,
      projectedPresentDays: 0,
      projectedPercentage: 0,
      projectedStatus: fallbackStatus,
      daysNeededFor75: 0,
      daysCanMissAt75: 0,
    };
  }

  if (T === 0 && U === 0) {
    return {
      valid: false,
      error: 'Enter at least 1 total day or upcoming day.',
      currentPercentage: 0,
      currentStatus: fallbackStatus,
      projectedTotalDays: 0,
      projectedPresentDays: 0,
      projectedPercentage: 0,
      projectedStatus: fallbackStatus,
      daysNeededFor75: 0,
      daysCanMissAt75: 0,
    };
  }

  if (P > T) {
    return {
      valid: false,
      error: 'Days present cannot exceed total days.',
      currentPercentage: 0,
      currentStatus: fallbackStatus,
      projectedTotalDays: 0,
      projectedPresentDays: 0,
      projectedPercentage: 0,
      projectedStatus: fallbackStatus,
      daysNeededFor75: 0,
      daysCanMissAt75: 0,
    };
  }

  if (A > U) {
    return {
      valid: false,
      error: 'Days you plan to attend cannot exceed upcoming days.',
      currentPercentage: 0,
      currentStatus: fallbackStatus,
      projectedTotalDays: 0,
      projectedPresentDays: 0,
      projectedPercentage: 0,
      projectedStatus: fallbackStatus,
      daysNeededFor75: 0,
      daysCanMissAt75: 0,
    };
  }

  const currentPercentage = T > 0 ? Number(((P / T) * 100).toFixed(2)) : 0;
  const projectedTotalDays = T + U;
  const projectedPresentDays = P + A;
  const projectedPercentage =
    projectedTotalDays > 0
      ? Number(((projectedPresentDays / projectedTotalDays) * 100).toFixed(2))
      : 0;

  const daysNeededFor75 = Math.max(0, 3 * projectedTotalDays - 4 * projectedPresentDays);
  const daysCanMissAt75 = Math.max(
    0,
    Math.floor(projectedPresentDays / 0.75 - projectedTotalDays)
  );

  return {
    valid: true,
    currentPercentage,
    currentStatus: getAttendanceStatus(currentPercentage),
    projectedTotalDays,
    projectedPresentDays,
    projectedPercentage,
    projectedStatus: getAttendanceStatus(projectedPercentage),
    daysNeededFor75,
    daysCanMissAt75,
  };
}
