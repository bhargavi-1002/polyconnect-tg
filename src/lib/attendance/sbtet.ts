import { getAttendanceStatus } from './config.ts';
import { SBTET_PIN_REGEX } from './pin.ts';

export { SBTET_PIN_REGEX };
export const SBTET_PORTAL_ATTENDANCE_URL =
  'https://sbtet.telangana.gov.in/api/api/PreExamination/getAttendanceReport';

export interface MonthlyAttendanceItem {
  month: string;
  workingDays: number;
  attendedDays: number;
  absentDays?: number;
  halfPresentDays?: number;
  errorDays?: number;
  percentage: number;
}

export interface DailyAttendanceItem {
  date: string;
  day: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Holiday' | 'Weekend' | 'Error';
}

export interface SubjectAttendanceItem {
  subjectCode: string;
  subjectName: string;
  conductedDays: number;
  attendedDays: number;
  percentage: number;
}

export interface AttendanceRecord {
  pin: string;
  studentName?: string;
  collegeCode?: string;
  collegeName?: string;
  branchCode?: string;
  scheme?: string;
  semester?: string;
  academicYear?: string;
  overallPercentage: number;
  totalWorkingDays: number;
  attendedDays: number;
  absentDays?: number;
  semesterWorkingDays?: number;
  semesterPercentage?: number;
  status: string;
  lastUpdated?: string;
  monthly?: MonthlyAttendanceItem[];
  daily?: DailyAttendanceItem[];
  subjects?: SubjectAttendanceItem[];
}

export interface AttendanceLookupResponse {
  state:
    | 'found'
    | 'not_found'
    | 'invalid_pin'
    | 'unauthorized'
    | 'source_unavailable'
    | 'invalid_response'
    | 'server_error';
  message: string;
  record?: AttendanceRecord;
}

export interface SbtetTableRow {
  Pin?: string;
  Name?: string;
  CollegeCode?: string;
  BranchCode?: string;
  Scheme?: string;
  Semester?: string;
  WorkingDays?: number;
  NumberOfDaysPresent?: number;
  Percentage?: number;
  TotalWorkingDays?: number;
  TotalPercentage?: number;
  UpdatedDate?: string;
}

export interface SbtetDailyRow {
  Date?: string | null;
  Status?: string | null;
  AttendanceMonth?: string | null;
  mnt?: number | null;
  Day?: string | null;
  yr?: number | null;
}

export interface SbtetRawResponse {
  Table?: SbtetTableRow[];
  Table1?: SbtetDailyRow[];
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function parseSbtetRawPayload(raw: unknown): SbtetRawResponse | null {
  let parsed: unknown = raw;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const obj = parsed as SbtetRawResponse;
  if (!Array.isArray(obj.Table)) {
    return null;
  }
  return obj;
}

export function getSbtetEligibilityStatus(percentage: number): string {
  const status = getAttendanceStatus(percentage);
  return `${status.label} (${status.ruleText})`;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatDateYmd(isoDate: string): string {
  const match = isoDate.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : isoDate;
}

function formatWeekday(ymd: string): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return WEEKDAY_NAMES[dt.getUTCDay()] ?? '';
}

export function mapSbtetToAttendanceRecord(
  normalizedPin: string,
  payload: SbtetRawResponse
): AttendanceRecord | null {
  const summary = payload.Table?.[0];
  if (!summary) return null;

  const workingDays = Number(summary.WorkingDays ?? 0);
  const attendedDays = Number(summary.NumberOfDaysPresent ?? 0);

  if (!Number.isFinite(workingDays) || !Number.isFinite(attendedDays)) {
    return null;
  }

  const rawPercentage = Number(summary.Percentage);
  const overallPercentage = Number.isFinite(rawPercentage)
    ? roundTwo(rawPercentage)
    : workingDays > 0
      ? roundTwo((attendedDays / workingDays) * 100)
      : 0;

  const absentDays = Math.max(0, workingDays - attendedDays);
  const semesterWorkingDays = Number(summary.TotalWorkingDays);
  const semesterPercentage = Number(summary.TotalPercentage);

  // Aggregate monthly & daily rows from Table1
  const table1 = Array.isArray(payload.Table1) ? payload.Table1 : [];
  const monthBuckets = new Map<
    string,
    {
      label: string;
      sortKey: number;
      workingDays: number;
      attendedDays: number;
      absentDays: number;
      halfPresentDays: number;
      errorDays: number;
    }
  >();
  const daily: DailyAttendanceItem[] = [];
  const seenDates = new Set<string>();

  for (const row of table1) {
    const ymd = row.Date ? formatDateYmd(row.Date) : '';
    if (ymd) {
      if (seenDates.has(ymd)) {
        continue;
      }
      seenDates.add(ymd);
    }

    const statusCode = (row.Status ?? '').trim().toUpperCase();
    const isPresent = statusCode === 'P';
    const isAbsent = statusCode === 'A';
    const isHalf = statusCode === 'HD' || statusCode === 'HALF';
    const isHoliday = statusCode === 'H';
    const isWeekend = statusCode === 'W';
    const isNoRecord = statusCode === '-' || statusCode === '';
    const isError = !isPresent && !isAbsent && !isHalf && !isHoliday && !isWeekend && !isNoRecord;

    if (row.AttendanceMonth && row.yr && row.mnt) {
      const key = `${row.yr}-${String(row.mnt).padStart(2, '0')}`;
      const label = `${row.AttendanceMonth.slice(0, 3)} ${row.yr}`;
      const bucket = monthBuckets.get(key) ?? {
        label,
        sortKey: Number(row.yr) * 100 + Number(row.mnt),
        workingDays: 0,
        attendedDays: 0,
        absentDays: 0,
        halfPresentDays: 0,
        errorDays: 0,
      };
      if (isPresent) {
        bucket.workingDays += 1;
        bucket.attendedDays += 1;
      } else if (isAbsent) {
        bucket.workingDays += 1;
        bucket.absentDays += 1;
      } else if (isHalf) {
        bucket.workingDays += 1;
        bucket.halfPresentDays += 1;
      } else if (isError) {
        bucket.workingDays += 1;
        bucket.errorDays += 1;
      }
      monthBuckets.set(key, bucket);
    }

    if (ymd && (isPresent || isAbsent || isHalf || isHoliday || isWeekend || isError)) {
      const dailyStatus: DailyAttendanceItem['status'] = isPresent
        ? 'Present'
        : isAbsent
          ? 'Absent'
          : isHalf
            ? 'Half Day'
            : isHoliday
              ? 'Holiday'
              : isWeekend
                ? 'Weekend'
                : 'Error';
      daily.push({
        date: ymd,
        day: formatWeekday(ymd),
        status: dailyStatus,
      });
    }
  }

  const monthly: MonthlyAttendanceItem[] = Array.from(monthBuckets.values())
    .filter((m) => m.workingDays > 0 || m.errorDays > 0)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map((m) => ({
      month: m.label,
      workingDays: m.workingDays,
      attendedDays: m.attendedDays,
      absentDays: m.absentDays,
      halfPresentDays: m.halfPresentDays,
      errorDays: m.errorDays,
      percentage: m.workingDays > 0 ? roundTwo((m.attendedDays / m.workingDays) * 100) : 0,
    }));

  // Most recent daily entries first
  daily.sort((a, b) => b.date.localeCompare(a.date));

  const lastUpdated =
    typeof summary.UpdatedDate === 'string' && summary.UpdatedDate.trim()
      ? summary.UpdatedDate.replace('T', ' ').slice(0, 16)
      : undefined;

  return {
    pin: (summary.Pin || normalizedPin).trim().toUpperCase(),
    studentName: typeof summary.Name === 'string' ? summary.Name.trim() : undefined,
    collegeCode: typeof summary.CollegeCode === 'string' ? summary.CollegeCode.trim() : undefined,
    branchCode: typeof summary.BranchCode === 'string' ? summary.BranchCode.trim() : undefined,
    scheme: typeof summary.Scheme === 'string' ? summary.Scheme.trim() : undefined,
    semester: typeof summary.Semester === 'string' ? summary.Semester.trim() : undefined,
    overallPercentage,
    totalWorkingDays: workingDays,
    attendedDays,
    absentDays,
    semesterWorkingDays:
      Number.isFinite(semesterWorkingDays) && semesterWorkingDays > 0
        ? semesterWorkingDays
        : undefined,
    semesterPercentage: Number.isFinite(semesterPercentage)
      ? roundTwo(semesterPercentage)
      : undefined,
    status: getSbtetEligibilityStatus(overallPercentage),
    lastUpdated,
    monthly: monthly.length > 0 ? monthly : undefined,
    daily: daily.length > 0 ? daily : undefined,
  };
}

export async function fetchLiveSbtetAttendance(
  normalizedPin: string
): Promise<AttendanceLookupResponse> {
  const url = `${SBTET_PORTAL_ATTENDANCE_URL}?Pin=${encodeURIComponent(normalizedPin)}`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const logFailure = (failureType: string) => {
      console.warn(
        `[attendance-lookup] failure=${failureType} attempt=${attempt} durationMs=${Date.now() - startedAt}`
      );
    };

    try {
      const upstream = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'PolyConnectTG/1.0',
        },
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (upstream.status === 401 || upstream.status === 403) {
        logFailure(`http_${upstream.status}`);
        return {
          state: 'unauthorized',
          message: 'Access to the attendance record is not authorized for this request.',
        };
      }

      if (upstream.status === 404) {
        logFailure('http_404');
        return {
          state: 'not_found',
          message: 'No attendance record was found on SBTET Telangana for this Polytechnic PIN.',
        };
      }

      if (!upstream.ok) {
        logFailure(`http_${upstream.status}`);
        return {
          state: 'source_unavailable',
          message: `SBTET Telangana portal returned HTTP ${upstream.status}. Please try again in a moment.`,
        };
      }

      const rawText = await upstream.text();
      let jsonPayload: unknown;
      try {
        jsonPayload = JSON.parse(rawText);
      } catch {
        logFailure('invalid_json');
        return {
          state: 'invalid_response',
          message: 'Received an unexpected non-JSON response from SBTET Telangana.',
        };
      }

      const parsed = parseSbtetRawPayload(jsonPayload);
      if (!parsed) {
        logFailure('invalid_response');
        return {
          state: 'invalid_response',
          message: 'Received an invalid attendance structure from SBTET Telangana.',
        };
      }

      const record = mapSbtetToAttendanceRecord(normalizedPin, parsed);
      if (!record) {
        return {
          state: 'not_found',
          message: 'No attendance record was found on SBTET Telangana for this Polytechnic PIN.',
        };
      }

      return {
        state: 'found',
        message: 'Live attendance record retrieved from SBTET Telangana.',
        record,
      };
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      logFailure(isTimeout ? 'timeout' : 'connection_error');
      if (attempt < 2) {
        continue;
      }
      return {
        state: 'source_unavailable',
        message:
          'Could not reach the SBTET Telangana portal right now (timeout or network error). You can retry or use the manual Attendance Calculator below.',
      };
    }
  }

  return {
    state: 'source_unavailable',
    message:
      'Could not reach the SBTET Telangana portal right now (timeout or network error). You can retry or use the manual Attendance Calculator below.',
  };
}

export function getAbsentBreakdownNote(record: AttendanceRecord): string | null {
  if (!record.monthly || record.monthly.length === 0) return null;
  const summaryAbsent =
    typeof record.absentDays === 'number'
      ? record.absentDays
      : Math.max(0, record.totalWorkingDays - record.attendedDays);
  const sumAbsent = record.monthly.reduce(
    (acc, m) => acc + (typeof m.absentDays === 'number' ? m.absentDays : 0),
    0
  );
  const sumError = record.monthly.reduce(
    (acc, m) => acc + (typeof m.errorDays === 'number' ? m.errorDays : 0),
    0
  );
  if (sumError > 0 && sumAbsent + sumError === summaryAbsent) {
    return `${summaryAbsent} absent in summary = ${sumAbsent} absent + ${sumError} error ${
      sumError === 1 ? 'day' : 'days'
    }`;
  }
  return null;
}

export function getSummaryMonthlyNote(record: AttendanceRecord): string | null {
  if (!record.monthly || record.monthly.length === 0) return null;
  const sumWorking = record.monthly.reduce((acc, m) => acc + m.workingDays, 0);
  const sumPresent = record.monthly.reduce((acc, m) => acc + m.attendedDays, 0);
  if (sumWorking !== record.totalWorkingDays || sumPresent !== record.attendedDays) {
    return `Note: SBTET summary reports ${record.attendedDays} present / ${record.totalWorkingDays} working days, while daily logs sum to ${sumPresent} / ${sumWorking} days. Both are shown as reported.`;
  }
  return null;
}
