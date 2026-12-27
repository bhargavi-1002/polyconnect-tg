import {
  ATTENDANCE_THRESHOLDS,
  getAttendanceStatus,
  type AttendanceStatusMeta,
} from './config.ts';
import type { MonthlyAttendanceItem } from './sbtet.ts';

export interface BunkPlannerInput {
  presentDays: number; // P
  conductedDays: number; // T
  semesterTotalDays: number | null; // S (null if unknown / not provided)
  simulatedBunkDays?: number; // X ("If I bunk X days")
  monthly?: MonthlyAttendanceItem[];
}

export interface BunkPlannerResult {
  valid: boolean;
  error?: string;
  hasDiscrepancy: boolean;
  discrepancyMessage?: string;
  hasSemesterTotal: boolean;
  presentDays: number;
  conductedDays: number;
  semesterTotalDays: number | null;
  remainingDays: number; // R = S - T
  neededFor75: number; // ceil(0.75 * S)
  bunkDays: number; // max(0, min(R, P + R - needed))
  mustAttend: number; // max(0, needed - P)
  reachable75: boolean;
  bestPossiblePercentage: number;
  safeToSkipNow: number; // max(0, floor(4P / 3) - T)
  simulatedBunkDays: number;
  simulatedPercentage: number;
  simulatedStatus: AttendanceStatusMeta;
}

function roundTwo(v: number): number {
  return Math.round(v * 100) / 100;
}

export function checkSummaryVsMonthlyDiscrepancy(
  presentDays: number,
  conductedDays: number,
  monthly?: MonthlyAttendanceItem[]
): { hasDiscrepancy: boolean; message?: string } {
  if (!monthly || monthly.length === 0) {
    return { hasDiscrepancy: false };
  }
  const monthlyConducted = monthly.reduce((sum, m) => sum + m.workingDays, 0);
  const monthlyPresent = monthly.reduce((sum, m) => sum + m.attendedDays, 0);

  if (monthlyConducted !== conductedDays || monthlyPresent !== presentDays) {
    return {
      hasDiscrepancy: true,
      message: `Summary totals (${presentDays}/${conductedDays}) differ from monthly breakdown (${monthlyPresent}/${monthlyConducted}). Confirm your official numbers with your college before relying on bunk counts.`,
    };
  }
  return { hasDiscrepancy: false };
}

export function calculateBunkPlan(input: BunkPlannerInput): BunkPlannerResult {
  const P = Number(input.presentDays);
  const T = Number(input.conductedDays);
  const S = input.semesterTotalDays === null ? null : Number(input.semesterTotalDays);
  const rawX = Number(input.simulatedBunkDays ?? 0);

  const fallbackStatus = getAttendanceStatus(0);

  if (!Number.isFinite(P) || !Number.isFinite(T) || P < 0 || T < 0) {
    return {
      valid: false,
      error: 'Conducted and present days cannot be negative.',
      hasDiscrepancy: false,
      hasSemesterTotal: S !== null,
      presentDays: 0,
      conductedDays: 0,
      semesterTotalDays: S,
      remainingDays: 0,
      neededFor75: 0,
      bunkDays: 0,
      mustAttend: 0,
      reachable75: false,
      bestPossiblePercentage: 0,
      safeToSkipNow: 0,
      simulatedBunkDays: 0,
      simulatedPercentage: 0,
      simulatedStatus: fallbackStatus,
    };
  }

  if (P > T) {
    return {
      valid: false,
      error: 'Days present (P) cannot exceed days conducted (T).',
      hasDiscrepancy: false,
      hasSemesterTotal: S !== null,
      presentDays: P,
      conductedDays: T,
      semesterTotalDays: S,
      remainingDays: 0,
      neededFor75: 0,
      bunkDays: 0,
      mustAttend: 0,
      reachable75: false,
      bestPossiblePercentage: 0,
      safeToSkipNow: 0,
      simulatedBunkDays: 0,
      simulatedPercentage: 0,
      simulatedStatus: fallbackStatus,
    };
  }

  if (S !== null && (!Number.isFinite(S) || S < 0 || S < T)) {
    return {
      valid: false,
      error:
        S !== null && S < T
          ? `Semester total working days (${S}) cannot be less than conducted days (${T}).`
          : 'Enter a valid semester total working days.',
      hasDiscrepancy: false,
      hasSemesterTotal: true,
      presentDays: P,
      conductedDays: T,
      semesterTotalDays: S,
      remainingDays: 0,
      neededFor75: 0,
      bunkDays: 0,
      mustAttend: 0,
      reachable75: false,
      bestPossiblePercentage: 0,
      safeToSkipNow: 0,
      simulatedBunkDays: 0,
      simulatedPercentage: 0,
      simulatedStatus: fallbackStatus,
    };
  }

  const discrepancy = checkSummaryVsMonthlyDiscrepancy(P, T, input.monthly);
  const safeToSkipNow = T > 0 ? Math.max(0, Math.floor((4 * P) / 3) - T) : 0;

  // Mode 1: Semester total S is provided
  if (S !== null) {
    const R = Math.max(0, S - T);
    const needed = Math.ceil((ATTENDANCE_THRESHOLDS.safeMinPct / 100) * S);
    const mustAttend = Math.max(0, needed - P);
    const reachable75 = S === 0 ? false : mustAttend <= R;
    const bunkDays = Math.max(0, Math.min(R, P + R - needed));
    const bestPossiblePercentage = S > 0 ? roundTwo(((P + R) / S) * 100) : 0;

    const X = Math.max(0, Math.min(R, Number.isFinite(rawX) ? Math.trunc(rawX) : 0));
    const finalAttended = P + (R - X);
    const simulatedPercentage = S > 0 ? roundTwo((finalAttended / S) * 100) : 0;

    return {
      valid: true,
      hasDiscrepancy: discrepancy.hasDiscrepancy,
      discrepancyMessage: discrepancy.message,
      hasSemesterTotal: true,
      presentDays: P,
      conductedDays: T,
      semesterTotalDays: S,
      remainingDays: R,
      neededFor75: needed,
      bunkDays,
      mustAttend,
      reachable75,
      bestPossiblePercentage,
      safeToSkipNow,
      simulatedBunkDays: X,
      simulatedPercentage,
      simulatedStatus: getAttendanceStatus(simulatedPercentage),
    };
  }

  // Mode 2: Without S — use conducted days T + simulated X
  const X = Math.max(0, Number.isFinite(rawX) ? Math.trunc(rawX) : 0);
  const totalAfterBunk = T + X;
  const simulatedPercentage = totalAfterBunk > 0 ? roundTwo((P / totalAfterBunk) * 100) : 0;

  return {
    valid: true,
    hasDiscrepancy: discrepancy.hasDiscrepancy,
    discrepancyMessage: discrepancy.message,
    hasSemesterTotal: false,
    presentDays: P,
    conductedDays: T,
    semesterTotalDays: null,
    remainingDays: 0,
    neededFor75: 0,
    bunkDays: 0,
    mustAttend: 0,
    reachable75: T > 0 && P / T >= 0.75,
    bestPossiblePercentage: T > 0 ? roundTwo((P / T) * 100) : 0,
    safeToSkipNow,
    simulatedBunkDays: X,
    simulatedPercentage,
    simulatedStatus: getAttendanceStatus(simulatedPercentage),
  };
}
