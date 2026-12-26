export interface ParsedSbtetPin {
  valid: boolean;
  normalized: string;
  batchYearPrefix?: string;
  collegeCode?: string;
  branchCode?: string;
  rollNumber?: string;
  inferredScheme?: 'C-24' | 'C-21' | 'C-18';
  error?: string;
}

export interface SubjectAttendanceRow {
  subjectCode: string;
  subjectName: string;
  conducted: number;
  attended: number;
  absences: number;
  percentage: number;
  status: string;
}

export interface AttendanceFetchResult {
  status: 'success' | 'invalid_pin' | 'integration_unavailable' | 'error';
  message: string;
  officialPortalUrl: string;
  altPortalUrl: string;
  pinMetadata?: {
    batchYearPrefix: string;
    collegeCode: string;
    branchCode: string;
    inferredScheme: 'C-24' | 'C-21' | 'C-18';
  };
  studentInfo?: {
    branch: string;
    semester: string;
    academicPeriod: string;
    scheme: 'C-24' | 'C-21' | 'C-18';
  };
  subjects?: SubjectAttendanceRow[];
  dataSource: 'officially_verified' | 'integration_unavailable';
}

const PIN_REGEX = /^([0-9]{2})([0-9]{3})-([A-Z]{2,4})-([0-9]{3})$/;

export const OFFICIAL_SBTET_ATTENDANCE_URL =
  'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentAttendance';
export const ALT_SBTET_ATTENDANCE_URL =
  'https://exams.sbtet.telangana.gov.in/index.html#/Dashboard/Diploma/StudentAttendance';

/**
 * Validates SBTET Telangana Polytechnic PIN format (DDCCC-BBB-RRR).
 * Never logs or persists the PIN.
 */
export function parseSbtetPin(rawPin: string): ParsedSbtetPin {
  const normalized = rawPin.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, normalized, error: 'Please enter your Polytechnic PIN.' };
  }

  const match = PIN_REGEX.exec(normalized);
  if (!match) {
    return {
      valid: false,
      normalized,
      error:
        'Invalid PIN format. Expected SBTET format DDCCC-BBB-RRR (for example, 24001-CS-001).',
    };
  }

  const [, batchYearPrefix, collegeCode, branchCode, rollNumber] = match;
  const batchNum = Number(batchYearPrefix);
  const inferredScheme: 'C-24' | 'C-21' | 'C-18' =
    batchNum >= 24 ? 'C-24' : batchNum >= 21 ? 'C-21' : 'C-18';

  return {
    valid: true,
    normalized,
    batchYearPrefix,
    collegeCode,
    branchCode,
    rollNumber,
    inferredScheme,
  };
}

/**
 * Parses a CSV text with columns: Subject Code, Subject Name, Conducted, Attended
 */
export function parseAttendanceCsv(csvText: string): {
  rows: SubjectAttendanceRow[];
  error?: string;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], error: 'CSV is empty.' };
  }

  const rows: SubjectAttendanceRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim());
    if (parts.length < 4) continue;
    // Skip header row if present
    if (i === 0 && /code/i.test(parts[0]) && /conducted/i.test(parts[2])) {
      continue;
    }
    const conducted = Number(parts[2]);
    const attended = Number(parts[3]);
    if (
      !Number.isFinite(conducted) ||
      !Number.isFinite(attended) ||
      conducted <= 0 ||
      attended < 0 ||
      attended > conducted
    ) {
      return {
        rows: [],
        error: `Invalid numbers on line ${i + 1}: attended (${parts[3]}) cannot exceed conducted (${parts[2]}).`,
      };
    }
    const pct = Number(((attended / conducted) * 100).toFixed(2));
    rows.push({
      subjectCode: parts[0].toUpperCase(),
      subjectName: parts[1],
      conducted,
      attended,
      absences: conducted - attended,
      percentage: pct,
      status: pct >= 75 ? 'Normal (>=75%)' : pct >= 65 ? 'Condonation (65-74.9%)' : 'Detained (<65%)',
    });
  }

  if (rows.length === 0) {
    return {
      rows: [],
      error: 'No valid rows found. Expected CSV format: SubjectCode, SubjectName, Conducted, Attended',
    };
  }

  return { rows };
}
