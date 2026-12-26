export type AttendanceStatus = 'safe' | 'condonation' | 'shortage';

export interface AttendanceMetrics {
  conducted: number;
  attended: number;
  missed: number;
  percentage: number;
  status: AttendanceStatus;
  classesNeededForTarget: number;
  classesCanMiss: number;
  targetPct: number;
}

export function calculateAttendanceMetrics(
  conducted: number,
  attended: number,
  targetPct = 75
): AttendanceMetrics {
  const safeConducted = Math.max(0, Math.floor(conducted));
  const safeAttended = Math.min(safeConducted, Math.max(0, Math.floor(attended)));
  const missed = safeConducted - safeAttended;
  const percentage =
    safeConducted === 0 ? 0 : Number(((safeAttended / safeConducted) * 100).toFixed(2));

  // SBTET Telangana norms: >=75% safe, 65%-74.99% condonation range, <65% detained/shortage
  let status: AttendanceStatus = 'safe';
  if (safeConducted > 0) {
    if (percentage < 65) status = 'shortage';
    else if (percentage < targetPct) status = 'condonation';
  }

  let classesNeededForTarget = 0;
  if (safeConducted > 0 && percentage < targetPct && targetPct < 100) {
    classesNeededForTarget = Math.max(
      0,
      Math.ceil((targetPct * safeConducted - 100 * safeAttended) / (100 - targetPct))
    );
  }

  let classesCanMiss = 0;
  if (safeConducted > 0 && percentage >= targetPct && targetPct > 0) {
    const maxTotal = Math.floor((100 * safeAttended) / targetPct);
    classesCanMiss = Math.max(0, maxTotal - safeConducted);
  }

  return {
    conducted: safeConducted,
    attended: safeAttended,
    missed,
    percentage,
    status,
    classesNeededForTarget,
    classesCanMiss,
    targetPct,
  };
}
