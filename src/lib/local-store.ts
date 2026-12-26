export type DataSourceType =
  | 'institution_verified'
  | 'student_provided'
  | 'public_information';

export interface LocalStudentPrefs {
  studentName: string;
  collegeName: string;
  branchCode: string;
  semester: number;
  regulation: 'C-21' | 'C-24' | 'C-18';
  targetAttendancePct: number;
}

export interface LocalAttendanceItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  semester: number;
  conducted: number;
  attended: number;
  dataSource: DataSourceType;
  updatedAt: string;
}

export interface LocalSbtetSubject {
  subjectCode: string;
  subjectName: string;
  internalMarks: number;
  externalMarks: number;
  totalMarks: number;
  maxMarks: number;
  credits: number;
  grade: string;
  gradePoints: number | null;
  status: 'PASS' | 'FAIL' | 'ABSENT';
}

export interface LocalSbtetResult {
  id: string;
  regulation: 'C-21' | 'C-24' | 'C-18' | 'OTHER';
  semester: number;
  examSession: string;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  sgpa: number | null;
  passedSubjects: number;
  failedSubjects: number;
  backlogCount: number;
  status: 'PASS' | 'FAIL';
  dataSource: DataSourceType;
  subjects: LocalSbtetSubject[];
  createdAt: string;
}

const KEYS = {
  PREFS: 'polyconnect_tg_prefs_v1',
  ATTENDANCE: 'polyconnect_tg_attendance_v1',
  RESULTS: 'polyconnect_tg_results_v1',
  BOOKMARKS: 'polyconnect_tg_bookmarks_v1',
  READ_NOTIFS: 'polyconnect_tg_read_notifs_v1',
};

export const DEFAULT_PREFS: LocalStudentPrefs = {
  studentName: '',
  collegeName: '',
  branchCode: 'CSE',
  semester: 1,
  regulation: 'C-21',
  targetAttendancePct: 75,
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export const localStore = {
  getPrefs: () => safeRead<LocalStudentPrefs>(KEYS.PREFS, DEFAULT_PREFS),
  setPrefs: (prefs: LocalStudentPrefs) => safeWrite(KEYS.PREFS, prefs),

  getAttendance: () => safeRead<LocalAttendanceItem[]>(KEYS.ATTENDANCE, []),
  setAttendance: (items: LocalAttendanceItem[]) => safeWrite(KEYS.ATTENDANCE, items),

  getResults: () => safeRead<LocalSbtetResult[]>(KEYS.RESULTS, []),
  setResults: (items: LocalSbtetResult[]) => safeWrite(KEYS.RESULTS, items),

  getBookmarks: () => safeRead<string[]>(KEYS.BOOKMARKS, []),
  setBookmarks: (ids: string[]) => safeWrite(KEYS.BOOKMARKS, ids),

  getReadNotifs: () => safeRead<string[]>(KEYS.READ_NOTIFS, []),
  setReadNotifs: (ids: string[]) => safeWrite(KEYS.READ_NOTIFS, ids),

  clearAllLocalData: () => {
    if (typeof window === 'undefined') return;
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  },
};
