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
  const targetPct = Number(params.targetPct ?? 75);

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
  let statusLabel = `Estimated Normal Eligibility (≥ ${targetPct}%)`;

  if (percentage < 65) {
    bracket = 'detained';
    statusLabel = 'Estimated Detained Range (< 65%)';
  } else if (percentage < targetPct) {
    bracket = 'condonation';
    statusLabel = `Estimated Potential Condonation Range (65% – ${(targetPct - 0.01).toFixed(2)}%)`;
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
