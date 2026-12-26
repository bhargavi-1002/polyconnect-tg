export type SbtetSchemeId = 'C-24' | 'C-21' | 'C-18' | 'ANNUAL' | 'OTHER';

export interface SbtetSchemeRule {
  id: SbtetSchemeId;
  label: string;
  academicApplicability: string;
  effectivePeriod: string;
  normalThresholdPct: number;
  condonationMinPct: number | null;
  eligibilityConditions: string;
  officialSource: string;
  lastVerifiedDate: string;
  isVerifiedRule: boolean;
}

export const SBTET_SCHEME_RULES: Record<SbtetSchemeId, SbtetSchemeRule> = {
  'C-24': {
    id: 'C-24',
    label: 'C-24 Scheme (Semester)',
    academicApplicability: 'Telangana Polytechnic Diploma (Semester System)',
    effectivePeriod: '2024–Present',
    normalThresholdPct: 75,
    condonationMinPct: 65,
    eligibilityConditions:
      '75% and above Total Attended Days (TAD) via biometric/FRS for regular exam eligibility; 65% to <75% may be considered for medical condonation with valid documentation, fee, and institutional/SBTET approval.',
    officialSource: 'https://sbtet.telangana.gov.in/',
    lastVerifiedDate: '2026-12-27',
    isVerifiedRule: true,
  },
  'C-21': {
    id: 'C-21',
    label: 'C-21 Scheme (Semester)',
    academicApplicability: 'Telangana Polytechnic Diploma (Semester System)',
    effectivePeriod: '2021–2024',
    normalThresholdPct: 75,
    condonationMinPct: 65,
    eligibilityConditions:
      '75% minimum attendance via biometric/FRS; 65% to <75% falls in the potential medical condonation range subject to documentation and approval; below 65% is detained.',
    officialSource: 'https://sbtet.telangana.gov.in/',
    lastVerifiedDate: '2026-12-27',
    isVerifiedRule: true,
  },
  'C-18': {
    id: 'C-18',
    label: 'C-18 Scheme (Semester)',
    academicApplicability: 'Telangana Polytechnic Diploma (Legacy Semester)',
    effectivePeriod: '2018–2021',
    normalThresholdPct: 75,
    condonationMinPct: 65,
    eligibilityConditions:
      '75% normal threshold; 65% to <75% potential condonation on medical grounds with approval; below 65% detained.',
    officialSource: 'https://sbtet.telangana.gov.in/',
    lastVerifiedDate: '2026-12-27',
    isVerifiedRule: true,
  },
  ANNUAL: {
    id: 'ANNUAL',
    label: 'Year-wise / Non-Semester',
    academicApplicability: 'Annual Polytechnic / Specialized Diploma Courses',
    effectivePeriod: 'Applicable Academic Year',
    normalThresholdPct: 75,
    condonationMinPct: 65,
    eligibilityConditions:
      'Calculated across cumulative annual instructional working days; verify batch-specific circulars with your college.',
    officialSource: 'https://sbtet.telangana.gov.in/',
    lastVerifiedDate: '2026-12-27',
    isVerifiedRule: true,
  },
  OTHER: {
    id: 'OTHER',
    label: 'Other / Unlisted Notification',
    academicApplicability: 'Special or Institution-Specific Notification',
    effectivePeriod: 'Verify with Institution',
    normalThresholdPct: 75,
    condonationMinPct: null,
    eligibilityConditions:
      'Exact condonation or notification-specific rules could not be verified automatically. Please verify the applicable circular with your Polytechnic examination branch.',
    officialSource: 'https://sbtet.telangana.gov.in/',
    lastVerifiedDate: '2026-12-27',
    isVerifiedRule: false,
  },
};

export type AttendanceStatusType =
  | 'normal_eligible'
  | 'below_normal_condonation'
  | 'below_normal_unverified'
  | 'below_condonation'
  | 'insufficient';

export interface CurrentAttendanceAnalysis {
  valid: boolean;
  error?: string;
  attendedDays: number;
  conductedDays: number;
  missedDays: number;
  percentage: number;
  status: AttendanceStatusType;
  statusLabel: string;
  differenceFromThresholdPct: number;
  additionalDaysNeeded: number;
  canMissDays: number;
  explanations: string[];
  rule: SbtetSchemeRule;
}

export interface FuturePredictionResult {
  valid: boolean;
  error?: string;
  completedDays: number;
  attendedDays: number;
  remainingDays: number;
  finalTotalDays: number;
  thresholdPct: number;
  requiredFutureAttended: number;
  maxFutureAbsences: number;
  isAchievable: boolean;
  maxPossiblePercentage: number;
  summaryText: string;
}

export function calculateCurrentAttendance(params: {
  attendedDays: number;
  conductedDays: number;
  schemeId?: SbtetSchemeId;
}): CurrentAttendanceAnalysis {
  const rule = SBTET_SCHEME_RULES[params.schemeId || 'C-24'];
  const attended = Number(params.attendedDays);
  const conducted = Number(params.conductedDays);

  if (!Number.isFinite(attended) || !Number.isFinite(conducted) || attended < 0 || conducted < 0) {
    return {
      valid: false,
      error: 'Attendance days must be non-negative whole numbers.',
      attendedDays: 0,
      conductedDays: 0,
      missedDays: 0,
      percentage: 0,
      status: 'insufficient',
      statusLabel: 'Insufficient information to determine eligibility',
      differenceFromThresholdPct: 0,
      additionalDaysNeeded: 0,
      canMissDays: 0,
      explanations: [],
      rule,
    };
  }

  if (conducted === 0) {
    return {
      valid: false,
      error: 'Total instructional days conducted must be greater than zero.',
      attendedDays: 0,
      conductedDays: 0,
      missedDays: 0,
      percentage: 0,
      status: 'insufficient',
      statusLabel: 'Insufficient information to determine eligibility',
      differenceFromThresholdPct: 0,
      additionalDaysNeeded: 0,
      canMissDays: 0,
      explanations: [],
      rule,
    };
  }

  if (attended > conducted) {
    return {
      valid: false,
      error: 'Total days attended cannot exceed total instructional days conducted.',
      attendedDays: attended,
      conductedDays: conducted,
      missedDays: 0,
      percentage: 0,
      status: 'insufficient',
      statusLabel: 'Insufficient information to determine eligibility',
      differenceFromThresholdPct: 0,
      additionalDaysNeeded: 0,
      canMissDays: 0,
      explanations: [],
      rule,
    };
  }

  const percentage = Number(((attended / conducted) * 100).toFixed(2));
  const missedDays = conducted - attended;
  const differenceFromThresholdPct = Number((percentage - rule.normalThresholdPct).toFixed(2));

  let status: AttendanceStatusType = 'normal_eligible';
  let statusLabel = 'Eligible under normal attendance threshold';

  if (percentage < rule.normalThresholdPct) {
    if (rule.condonationMinPct === null) {
      status = 'below_normal_unverified';
      statusLabel = 'Below normal threshold — verify notification rules with institution';
    } else if (percentage >= rule.condonationMinPct) {
      status = 'below_normal_condonation';
      statusLabel = 'Potential condonation category';
    } else {
      status = 'below_condonation';
      statusLabel = 'Below applicable condonation threshold';
    }
  }

  const additionalDaysNeeded =
    percentage >= rule.normalThresholdPct
      ? 0
      : Math.max(
          0,
          Math.ceil(
            (rule.normalThresholdPct * conducted - 100 * attended) /
              (100 - rule.normalThresholdPct)
          )
        );

  const canMissDays =
    percentage < rule.normalThresholdPct
      ? 0
      : Math.max(0, Math.floor((100 * attended) / rule.normalThresholdPct) - conducted);

  const explanations: string[] = [
    `Calculated attendance estimate: ${percentage}% (${attended} of ${conducted} instructional days).`,
  ];

  if (status === 'normal_eligible') {
    explanations.push(
      `You are ${differenceFromThresholdPct >= 0 ? `+${differenceFromThresholdPct}%` : `${differenceFromThresholdPct}%`} relative to the ${rule.normalThresholdPct}% normal threshold.`
    );
  } else if (status === 'below_normal_condonation') {
    explanations.push(
      `You are ${Math.abs(differenceFromThresholdPct)}% below the ${rule.normalThresholdPct}% normal threshold, within the ${rule.condonationMinPct}%–74.99% potential condonation range.`
    );
    explanations.push(
      'Condonation is not automatic—it requires valid medical documentation, applicable condonation fee, and institutional/SBTET approval.'
    );
  } else if (status === 'below_normal_unverified') {
    explanations.push(
      `You are ${Math.abs(differenceFromThresholdPct)}% below the ${rule.normalThresholdPct}% threshold. Please verify condonation or notification-specific rules with your Polytechnic institution.`
    );
  } else {
    explanations.push(
      `You are below the ${rule.condonationMinPct}% condonation floor (${Math.abs(differenceFromThresholdPct)}% below ${rule.normalThresholdPct}%), which falls in the detained category under standard SBTET rules.`
    );
  }

  return {
    valid: true,
    attendedDays: attended,
    conductedDays: conducted,
    missedDays,
    percentage,
    status,
    statusLabel,
    differenceFromThresholdPct,
    additionalDaysNeeded,
    canMissDays,
    explanations,
    rule,
  };
}

export function predictFutureAttendance(params: {
  completedDays: number;
  attendedDays: number;
  remainingDays: number;
  thresholdPct?: number;
}): FuturePredictionResult {
  const completed = Number(params.completedDays);
  const attended = Number(params.attendedDays);
  const remaining = Number(params.remainingDays);
  const threshold = Number(params.thresholdPct ?? 75);

  if (
    !Number.isFinite(completed) ||
    !Number.isFinite(attended) ||
    !Number.isFinite(remaining) ||
    !Number.isFinite(threshold) ||
    completed < 0 ||
    attended < 0 ||
    remaining < 0 ||
    threshold <= 0 ||
    threshold > 100
  ) {
    return {
      valid: false,
      error: 'Please enter valid non-negative numbers and a threshold between 1 and 100.',
      completedDays: 0,
      attendedDays: 0,
      remainingDays: 0,
      finalTotalDays: 0,
      thresholdPct: threshold,
      requiredFutureAttended: 0,
      maxFutureAbsences: 0,
      isAchievable: false,
      maxPossiblePercentage: 0,
      summaryText: '',
    };
  }

  if (attended > completed) {
    return {
      valid: false,
      error: 'Days already attended cannot exceed days already conducted.',
      completedDays: completed,
      attendedDays: attended,
      remainingDays: remaining,
      finalTotalDays: completed + remaining,
      thresholdPct: threshold,
      requiredFutureAttended: 0,
      maxFutureAbsences: 0,
      isAchievable: false,
      maxPossiblePercentage: 0,
      summaryText: '',
    };
  }

  const finalTotalDays = completed + remaining;
  if (finalTotalDays === 0) {
    return {
      valid: false,
      error: 'Total semester instructional days must be greater than zero.',
      completedDays: 0,
      attendedDays: 0,
      remainingDays: 0,
      finalTotalDays: 0,
      thresholdPct: threshold,
      requiredFutureAttended: 0,
      maxFutureAbsences: 0,
      isAchievable: false,
      maxPossiblePercentage: 0,
      summaryText: '',
    };
  }

  const requiredFutureAttended = Math.max(
    0,
    Math.ceil((threshold / 100) * finalTotalDays - attended)
  );
  const isAchievable = requiredFutureAttended <= remaining;
  const maxFutureAbsences = isAchievable ? remaining - requiredFutureAttended : 0;
  const maxPossiblePercentage = Number(
    (((attended + remaining) / finalTotalDays) * 100).toFixed(2)
  );

  let summaryText = '';
  if (!isAchievable) {
    summaryText = `Reaching ${threshold}% is mathematically unreachable with ${remaining} remaining instructional day(s). Attending all remaining days gives ${maxPossiblePercentage}%.`;
  } else if (requiredFutureAttended === 0) {
    summaryText = `You have already secured ${threshold}% for the ${finalTotalDays}-day semester. You can miss up to ${maxFutureAbsences} remaining instructional day(s) and still stay at or above ${threshold}%.`;
  } else {
    summaryText = `You need to attend the next ${requiredFutureAttended} instructional day(s) out of ${remaining} remaining to reach ${threshold}%. You can miss up to ${maxFutureAbsences} remaining instructional day(s); missing more may make your target mathematically unreachable.`;
  }

  return {
    valid: true,
    completedDays: completed,
    attendedDays: attended,
    remainingDays: remaining,
    finalTotalDays,
    thresholdPct: threshold,
    requiredFutureAttended,
    maxFutureAbsences,
    isAchievable,
    maxPossiblePercentage,
    summaryText,
  };
}
