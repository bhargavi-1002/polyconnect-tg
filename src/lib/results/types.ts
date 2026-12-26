export type ResultLookupState =
  | 'found'
  | 'not_found'
  | 'invalid_pin'
  | 'not_published'
  | 'withheld'
  | 'incomplete'
  | 'source_unavailable'
  | 'server_error';

export type SbtetScheme = 'C-24' | 'C-21' | 'C-18';
export type ExamType = 'Regular' | 'Supplementary';

export interface ResultSubjectRow {
  subjectCode: string;
  subjectName: string;
  marksObtained: number | null;
  maxMarks: number | null;
  grade: string | null;
  status: 'PASS' | 'FAIL' | 'ABSENT' | 'WITHHELD' | null;
}

export interface StudentResultRecord {
  pin: string;
  scheme: SbtetScheme;
  semester: string;
  examType: ExamType;
  examTitle: string;
  overallStatus: 'PASS' | 'FAIL' | 'WITHHELD' | 'INCOMPLETE';
  totalMarks: number | null;
  maxTotalMarks: number | null;
  subjects: ResultSubjectRow[];
  sourceTitle: string;
  sourceUrl: string;
  publishedDate: string | null;
  isSyntheticTest?: boolean;
}

export interface ResultLookupResponse {
  state: ResultLookupState;
  message: string;
  officialPortalUrl: string;
  record?: StudentResultRecord;
}
