import type { StudentResultRecord } from './types.ts';

/**
 * Synthetic fixtures strictly for local development & automated testing.
 * Never treated as real official student records.
 */
export const SYNTHETIC_TEST_RESULTS: Record<string, StudentResultRecord> = {
  '99001-CS-001': {
    pin: '99001-CS-001',
    scheme: 'C-24',
    semester: 'Semester 1',
    examType: 'Regular',
    examTitle: 'Synthetic Test Examination (C-24)',
    overallStatus: 'PASS',
    totalMarks: 248,
    maxTotalMarks: 300,
    subjects: [
      {
        subjectCode: 'CS-101',
        subjectName: 'Engineering Mathematics - I',
        marksObtained: 84,
        maxMarks: 100,
        grade: 'A',
        status: 'PASS',
      },
      {
        subjectCode: 'CS-102',
        subjectName: 'Programming in C',
        marksObtained: 88,
        maxMarks: 100,
        grade: 'A',
        status: 'PASS',
      },
      {
        subjectCode: 'CS-103',
        subjectName: 'Computer Fundamentals',
        marksObtained: 76,
        maxMarks: 100,
        grade: 'B+',
        status: 'PASS',
      },
    ],
    sourceTitle: 'Synthetic Development Fixture (Not Official Data)',
    sourceUrl: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
    publishedDate: '2026-01-15',
    isSyntheticTest: true,
  },
  '99001-CS-002': {
    pin: '99001-CS-002',
    scheme: 'C-24',
    semester: 'Semester 1',
    examType: 'Regular',
    examTitle: 'Synthetic Test Examination (C-24)',
    overallStatus: 'WITHHELD',
    totalMarks: null,
    maxTotalMarks: null,
    subjects: [],
    sourceTitle: 'Synthetic Development Fixture (Withheld Case)',
    sourceUrl: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
    publishedDate: '2026-01-15',
    isSyntheticTest: true,
  },
};
