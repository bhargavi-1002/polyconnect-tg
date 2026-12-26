export interface SbtetService {
  slug: string;
  title: string;
  shortDesc: string;
  icon: 'award' | 'check-square' | 'clock' | 'book-open' | 'file-spreadsheet' | 'badge-check';
  keywords: string[];
  explanation: string;
  primaryUrl: string;
  primaryLabel: string;
  requiredInfo: string[];
  secondaryLinks: Array<{ label: string; url: string }>;
}

export const OFFICIAL_SBTET_URLS = {
  home: 'https://sbtet.telangana.gov.in/',
  studentPortal: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal',
  attendance: 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentAttendance',
  epass: 'https://telanganaepass.cgg.gov.in/',
} as const;

export const SBTET_SERVICES: SbtetService[] = [
  {
    slug: 'results',
    title: 'Results',
    shortDesc: 'Regular & supplementary diploma marks.',
    icon: 'award',
    keywords: ['marks', 'memo', 'sgpa', 'cgpa', 'supply', 'supplementary', 'revaluation', 'backlog', 'pass', 'fail', 'c21', 'c24'],
    explanation:
      'Check your official SBTET Telangana regular and supplementary diploma examination results directly on the official Student Portal.',
    primaryUrl: OFFICIAL_SBTET_URLS.studentPortal,
    primaryLabel: 'Open Official SBTET Results Portal',
    requiredInfo: [
      'Your Polytechnic PIN (e.g., 24001-CS-001)',
      'Applicable semester and examination session',
      'CAPTCHA verification on the official portal',
    ],
    secondaryLinks: [
      { label: 'SBTET Telangana Main Website', url: OFFICIAL_SBTET_URLS.home },
    ],
  },
  {
    slug: 'attendance',
    title: 'Attendance',
    shortDesc: 'Biometric attendance & TAD status.',
    icon: 'check-square',
    keywords: ['biometric', 'frs', 'tad', 'working days', '75%', '65%', 'condonation', 'detained', 'shortage', 'pin'],
    explanation:
      'View your official biometric Total Attended Days (TAD) and percentage on the SBTET Student Attendance portal.',
    primaryUrl: OFFICIAL_SBTET_URLS.attendance,
    primaryLabel: 'Open Official SBTET Attendance Portal',
    requiredInfo: [
      'Your Polytechnic PIN (DDCCC-BBB-RRR)',
      'SBTET requires 75% attendance for normal exam eligibility',
      '65% to 74.99% may require medical condonation & institutional approval',
    ],
    secondaryLinks: [
      { label: 'SBTET Student Portal', url: OFFICIAL_SBTET_URLS.studentPortal },
    ],
  },
  {
    slug: 'timetable',
    title: 'Timetable',
    shortDesc: 'Semester exam & academic schedules.',
    icon: 'clock',
    keywords: ['schedule', 'exam dates', 'date sheet', 'time table', 'regular', 'supply', 'mid'],
    explanation:
      'Find official SBTET Telangana examination timetables and academic almanacs published on the board website.',
    primaryUrl: OFFICIAL_SBTET_URLS.home,
    primaryLabel: 'Open Official SBTET Timetables',
    requiredInfo: [
      'Check the Notifications / Examination section on the official portal',
      'Verify your scheme (C-24, C-21, or C-18) and branch',
    ],
    secondaryLinks: [
      { label: 'SBTET Student Portal', url: OFFICIAL_SBTET_URLS.studentPortal },
    ],
  },
  {
    slug: 'syllabus',
    title: 'Syllabus',
    shortDesc: 'C-24, C-21 & C-18 curriculum.',
    icon: 'book-open',
    keywords: ['curriculum', 'subjects', 'credits', 'c24', 'c21', 'c18', 'cse', 'ece', 'eee', 'mechanical', 'civil', 'notes'],
    explanation:
      'Access official SBTET Telangana diploma curriculum, subject codes, and credit structures for your branch and regulation.',
    primaryUrl: OFFICIAL_SBTET_URLS.home,
    primaryLabel: 'Open Official SBTET Curriculum',
    requiredInfo: [
      'Select your regulation (C-24, C-21, or C-18)',
      'Select your diploma branch (CSE, ECE, EEE, ME, CE, etc.) and semester',
    ],
    secondaryLinks: [
      { label: 'SBTET Student Portal', url: OFFICIAL_SBTET_URLS.studentPortal },
    ],
  },
  {
    slug: 'hall-tickets',
    title: 'Hall Tickets',
    shortDesc: 'Download exam admit cards.',
    icon: 'file-spreadsheet',
    keywords: ['admit card', 'hallticket', 'exam center', 'fee payment', 'condonation'],
    explanation:
      'Download your official SBTET semester examination hall ticket after completing exam fee payment and attendance verification.',
    primaryUrl: OFFICIAL_SBTET_URLS.studentPortal,
    primaryLabel: 'Open Official Hall Ticket Portal',
    requiredInfo: [
      'Your Polytechnic PIN and examination fee payment confirmation',
      'Minimum required attendance (or approved condonation)',
      'Verify subject codes and exam center printed on the hall ticket',
    ],
    secondaryLinks: [
      { label: 'Check Biometric Attendance First', url: OFFICIAL_SBTET_URLS.attendance },
    ],
  },
  {
    slug: 'certificates',
    title: 'Certificates',
    shortDesc: 'Bonafide, migration & memos.',
    icon: 'badge-check',
    keywords: ['bonafide', 'migration', 'transcripts', 'duplicate memo', 'provisional', 'pc', 'od', 'cmm', 'epass'],
    explanation:
      'Apply for or track official SBTET student certificates such as migration, transcripts, and duplicate marks memos.',
    primaryUrl: OFFICIAL_SBTET_URLS.studentPortal,
    primaryLabel: 'Open Official Student Services Portal',
    requiredInfo: [
      'Your Polytechnic PIN and registered mobile/email details',
      'Supporting documents required by SBTET Student Services',
    ],
    secondaryLinks: [
      { label: 'Telangana ePASS Scholarships', url: OFFICIAL_SBTET_URLS.epass },
    ],
  },
];

export function getServiceBySlug(slug: string): SbtetService | undefined {
  return SBTET_SERVICES.find((s) => s.slug === slug);
}
