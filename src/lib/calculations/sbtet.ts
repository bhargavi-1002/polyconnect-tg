import type { LocalSbtetSubject } from '@/lib/local-store';

export interface SbtetSubjectInput {
  subjectCode: string;
  subjectName: string;
  internalMarks: number;
  externalMarks: number;
  maxMarks: number;
  credits: number;
  grade?: string;
  status?: 'PASS' | 'FAIL' | 'ABSENT';
}

export interface ComputedSbtetResult {
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  sgpa: number | null;
  passedSubjects: number;
  failedSubjects: number;
  backlogCount: number;
  status: 'PASS' | 'FAIL';
  subjects: LocalSbtetSubject[];
  gradingNote: string;
}

const GRADE_POINTS_10: Record<string, number> = {
  'A+': 10,
  O: 10,
  A: 9,
  'B+': 8,
  B: 7,
  C: 6,
  D: 5,
  F: 0,
  AB: 0,
};

function inferSbtetGrade(pct: number, failed: boolean): { grade: string; points: number } {
  if (failed) return { grade: 'F', points: 0 };
  if (pct >= 90) return { grade: 'A+', points: 10 };
  if (pct >= 80) return { grade: 'A', points: 9 };
  if (pct >= 70) return { grade: 'B+', points: 8 };
  if (pct >= 60) return { grade: 'B', points: 7 };
  if (pct >= 50) return { grade: 'C', points: 6 };
  if (pct >= 35) return { grade: 'D', points: 5 };
  return { grade: 'F', points: 0 };
}

/**
 * Computes SBTET diploma totals, percentage, backlogs, and SGPA only when
 * the regulation uses credit-based grading (C-21 / C-24). Never invents SGPA for C-18/other.
 */
export function computeSbtetResult(
  subjects: SbtetSubjectInput[],
  regulation: 'C-21' | 'C-24' | 'C-18' | 'OTHER'
): ComputedSbtetResult {
  let totalMarks = 0;
  let maxMarks = 0;
  let passedSubjects = 0;
  let failedSubjects = 0;
  let totalCredits = 0;
  let weightedPoints = 0;

  const supportsSgpa = regulation === 'C-21' || regulation === 'C-24';

  const computedSubjects: LocalSbtetSubject[] = subjects.map((sub) => {
    const total = Number((sub.internalMarks + sub.externalMarks).toFixed(2));
    const max = Math.max(1, sub.maxMarks);
    const pct = (total / max) * 100;

    const isAbsent = sub.status === 'ABSENT' || sub.grade?.toUpperCase() === 'AB';
    const isFail =
      isAbsent ||
      sub.status === 'FAIL' ||
      sub.grade?.toUpperCase() === 'F' ||
      pct < 35;

    const status: 'PASS' | 'FAIL' | 'ABSENT' = isAbsent
      ? 'ABSENT'
      : isFail
        ? 'FAIL'
        : 'PASS';

    if (status === 'PASS') passedSubjects += 1;
    else failedSubjects += 1;

    totalMarks += total;
    maxMarks += max;

    let grade = sub.grade?.trim().toUpperCase() || '';
    let gradePoints: number | null = null;

    if (supportsSgpa) {
      if (grade && grade in GRADE_POINTS_10) {
        gradePoints = GRADE_POINTS_10[grade];
      } else {
        const inferred = inferSbtetGrade(pct, status !== 'PASS');
        grade = grade || inferred.grade;
        gradePoints = inferred.points;
      }
      if (sub.credits > 0) {
        totalCredits += sub.credits;
        weightedPoints += sub.credits * gradePoints;
      }
    } else {
      grade = grade || (status === 'PASS' ? 'PASS' : 'FAIL');
    }

    return {
      subjectCode: sub.subjectCode.trim().toUpperCase(),
      subjectName: sub.subjectName.trim(),
      internalMarks: sub.internalMarks,
      externalMarks: sub.externalMarks,
      totalMarks: total,
      maxMarks: max,
      credits: sub.credits,
      grade,
      gradePoints,
      status,
    };
  });

  const percentage = maxMarks > 0 ? Number(((totalMarks / maxMarks) * 100).toFixed(2)) : 0;
  const sgpa =
    supportsSgpa && totalCredits > 0
      ? Number((weightedPoints / totalCredits).toFixed(2))
      : null;

  const gradingNote = supportsSgpa
    ? `Calculated using ${regulation} credit-weighted 10-point scale.`
    : `Percentage-based calculation for ${regulation} (SGPA omitted when regulation uses percentage).`;

  return {
    totalMarks: Number(totalMarks.toFixed(2)),
    maxMarks: Number(maxMarks.toFixed(2)),
    percentage,
    sgpa,
    passedSubjects,
    failedSubjects,
    backlogCount: failedSubjects,
    status: failedSubjects > 0 ? 'FAIL' : 'PASS',
    subjects: computedSubjects,
    gradingNote,
  };
}

/**
 * Validates common SBTET Telangana PIN format (e.g., 23001-CS-001).
 * Never logged or exposed in URLs.
 */
export function validateSbtetPin(pin: string): boolean {
  const cleaned = pin.trim().toUpperCase();
  return /^[0-9]{5}-[A-Z]{2,4}-[0-9]{3}$/.test(cleaned);
}
