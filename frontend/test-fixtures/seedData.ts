import { Department, SectionItem, Student, FacultyProfile, AttendanceSession, AcademicYear } from '../src/types/attendance';

export const INITIAL_FACULTY: FacultyProfile = {
  id: 'fac-101',
  fullName: 'Dr. Rajesh Sharma',
  title: 'Associate Professor',
  employeeId: 'EMP-20491',
  email: 'rajesh.sharma@university.edu',
  department: 'Computer Science & Engineering',
  phone: '+91 98765 43210',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
};

export const INITIAL_DEPARTMENTS: Department[] = [
  // UG Courses
  {
    id: 'dept-aero',
    name: 'B.E – Aeronautical Engineering',
    code: 'AERO',
    deptCode: '101',
    icon: 'airplane-outline',
    color: '#64748B',
  },
  {
    id: 'dept-civil',
    name: 'B.E – Civil Engineering',
    code: 'CIVIL',
    deptCode: '103',
    icon: 'construct-outline',
    color: '#10B981',
  },
  {
    id: 'dept-cse',
    name: 'B.E – Computer Science and Engineering',
    code: 'CSE',
    deptCode: '104',
    icon: 'laptop-outline',
    color: '#3B82F6',
  },
  {
    id: 'dept-aiml',
    name: 'B.E – CSE(Artificial Intelligence and Machine Learning)',
    code: 'AIML',
    deptCode: '243',
    icon: 'bulb-outline',
    color: '#06B6D4',
  },
  {
    id: 'dept-cce',
    name: 'B.E – Computer and Communication Engineering',
    code: 'CCE',
    deptCode: '140',
    icon: 'git-network-outline',
    color: '#0284C7',
  },
  {
    id: 'dept-csbs',
    name: 'B.Tech – Computer Science & Business systems',
    code: 'CSBS',
    deptCode: '245',
    icon: 'briefcase-outline',
    color: '#8B5CF6',
  },
  {
    id: 'dept-ece',
    name: 'B.E – Electronics and Communication Engineering',
    code: 'ECE',
    deptCode: '106',
    icon: 'hardware-chip-outline',
    color: '#EC4899',
  },
  {
    id: 'dept-eee',
    name: 'B.E – Electrical and Electronics Engineering',
    code: 'EEE',
    deptCode: '105',
    icon: 'flash-outline',
    color: '#EAB308',
  },
  {
    id: 'dept-eie',
    name: 'B.E – Electronics and Instrumentation Engineering',
    code: 'EIE',
    deptCode: '107',
    icon: 'speedometer-outline',
    color: '#6366F1',
  },
  {
    id: 'dept-mech',
    name: 'B.E – Mechanical Engineering',
    code: 'MECH',
    deptCode: '114',
    icon: 'cog-outline',
    color: '#F59E0B',
  },
  {
    id: 'dept-robotics',
    name: 'B.E – Robotics and Automation',
    code: 'ROBOTICS',
    deptCode: '145',
    icon: 'hardware-chip-outline',
    color: '#F97316',
  },
  {
    id: 'dept-it',
    name: 'B.Tech – Information Technology',
    code: 'IT',
    deptCode: '205',
    icon: 'globe-outline',
    color: '#A855F7',
  },
  {
    id: 'dept-textile',
    name: 'B.Tech Textile Department',
    code: 'TEXTILE',
    deptCode: '212',
    icon: 'shirt-outline',
    color: '#14B8A6',
  },
  // PG Courses
  {
    id: 'dept-me-se',
    name: 'M.E – Structural Engineering',
    code: 'ME-SE',
    deptCode: '413',
    icon: 'business-outline',
    color: '#0D9488',
  },
  {
    id: 'dept-me-cse',
    name: 'M.E – Computer Science and Engineering',
    code: 'ME-CSE',
    deptCode: '405',
    icon: 'desktop-outline',
    color: '#2563EB',
  },
  {
    id: 'dept-me-ae',
    name: 'M.E – Applied Electronics',
    code: 'ME-AE',
    deptCode: '401',
    icon: 'radio-outline',
    color: '#D946EF',
  },
  {
    id: 'dept-me-vlsi',
    name: 'M.E – VLSI Design',
    code: 'ME-VLSI',
    deptCode: '419',
    icon: 'layers-outline',
    color: '#7C3AED',
  },
  {
    id: 'dept-me-cad',
    name: 'M.E – CAD/CAM',
    code: 'ME-CAD',
    deptCode: '404',
    icon: 'cube-outline',
    color: '#EA580C',
  },
  {
    id: 'dept-mtech-txt',
    name: 'M.Tech – Textile Technology',
    code: 'MTECH-TXT',
    deptCode: '512',
    icon: 'color-palette-outline',
    color: '#059669',
  },
  {
    id: 'dept-mba',
    name: 'MBA – Master of Business Administration',
    code: 'MBA',
    deptCode: '631',
    icon: 'trending-up-outline',
    color: '#4F46E5',
  },
  {
    id: 'dept-mca',
    name: 'MCA – Master of Computer Applications',
    code: 'MCA',
    deptCode: '621',
    icon: 'code-slash-outline',
    color: '#0891B2',
  },
];

const SECTIONS_PER_DEPT: Record<string, string[]> = {
  'dept-aero': ['A'],
  'dept-civil': ['A'],
  'dept-cse': ['A', 'B', 'C'],
  'dept-aiml': ['A', 'B'],
  'dept-cce': ['A'],
  'dept-csbs': ['A'],
  'dept-ece': ['A', 'B'],
  'dept-eee': ['A', 'B'],
  'dept-eie': ['A'],
  'dept-mech': ['A', 'B', 'E'],
  'dept-robotics': ['A'],
  'dept-it': ['A', 'B'],
  'dept-textile': ['A'],
  'dept-me-se': ['A'],
  'dept-me-cse': ['A'],
  'dept-me-ae': ['A'],
  'dept-me-vlsi': ['A'],
  'dept-me-cad': ['A'],
  'dept-mtech-txt': ['A'],
  'dept-mba': ['A', 'B'],
  'dept-mca': ['A', 'B'],
};

export const INITIAL_SECTIONS: SectionItem[] = [];

([1, 2, 3, 4] as AcademicYear[]).forEach((yr) => {
  INITIAL_DEPARTMENTS.forEach((dept) => {
    const secList = SECTIONS_PER_DEPT[dept.id] || ['A', 'B'];
    secList.forEach((sec) => {
      INITIAL_SECTIONS.push({
        id: `sec-${yr}-${dept.code.toLowerCase()}-${sec.toLowerCase()}`,
        departmentId: dept.id,
        departmentCode: dept.code,
        departmentName: dept.name,
        name: `Section ${sec}`,
        section: sec,
        year: yr,
        studentCount: sec === 'A' ? 45 : sec === 'B' ? 42 : 38,
      });
    });
  });
});

export const INITIAL_CLASSES = INITIAL_SECTIONS;

const STUDENT_NAMES = [
  'Aarav Sharma', 'Ananya Patel', 'Rohan Verma', 'Isha Deshmukh',
  'Aditya Nair', 'Pooja Iyer', 'Vikram Malhotra', 'Sneha Kulkarni',
  'Kabir Sengupta', 'Diya Joshi', 'Arjun Reddy', 'Kavya Pillai',
  'Siddharth Roy', 'Tanvi Mehta', 'Varun Rao', 'Meera Bhatt',
  'Rishi Kapoor', 'Avani Gupta', 'Karan Singhania', 'Nisha Aggarwal',
  'Devendra Chouhan', 'Rhea Bansal', 'Harsh Vardhan', 'Shreya Saxena',
  'Yashvardhan Jain', 'Anika Nambiar', 'Gaurav Tiwari', 'Simran Kaur',
  'Manish Pandey', 'Priyanka Das', 'Nikhil Bhatia', 'Rupal Mishra',
  'Aman Tripathi', 'Sakshi Goel', 'Tarun Mittal', 'Neha Soni',
  'Prateek Shukla', 'Zoya Khan', 'Sameer Quadri', 'Payal Sethi',
  'Kartik Anand', 'Deepika Rajput', 'Bhavesh Parmar', 'Komal Trivedi',
  'Chirag Chawla'
];

const AVATAR_URLS = [
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
];

const SAMPLE_ADDRESSES = [
  '2, Samiyar Street, Gandhinagar, Avadi, Chennai - 600054',
  'No 24, Gandhi Road, Tambaram, Chennai - 600045',
  'Plot 12, Anna Nagar West, Chennai - 600040',
  '5/18, T. Nagar Main Road, Chennai - 600017',
  '14, Velachery Bypass Road, Chennai - 600042',
  '88, GST Road, Chromepet, Chennai - 600044',
];

export const generateStudentsForSection = (
  departmentId: string,
  year: AcademicYear,
  section: string,
  count: number = 45
): Student[] => {
  const dept = INITIAL_DEPARTMENTS.find((d) => d.id === departmentId);
  const prefix = dept?.deptCode || '104';
  // Year 3 is 2024 batch ('24'), Year 4 is 2023 ('23'), Year 2 is 2025 ('25'), Year 1 is 2026 ('26')
  const yearDigit = year === 3 ? '24' : year === 4 ? '23' : year === 2 ? '25' : '26';
  const secId = `sec-${year}-${departmentId}-${section.toLowerCase()}`;

  return Array.from({ length: count }, (_, idx) => {
    const rollNum = idx + 1;
    const regNumStr = rollNum.toString().padStart(3, '0');
    let name = STUDENT_NAMES[idx % STUDENT_NAMES.length];
    let regNo = `1108${yearDigit}${prefix}${regNumStr}`;
    let phone = `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`;
    let parentPhone = `+91 94${Math.floor(10000000 + Math.random() * 90000000)}`;
    let address = SAMPLE_ADDRESSES[idx % SAMPLE_ADDRESSES.length];

    // Seed real student responses in CSE Year 3 Section A at their exact roll numbers
    if (departmentId.includes('cse') && section === 'A' && year === 3) {
      if (rollNum === 10) {
        name = 'DEEPAK S';
        regNo = `110824104010`;
        phone = '9342238936';
        parentPhone = '9360650541';
        address = '2, Samiyar Street, Gandhinagar, Avadi, Chennai -600054';
      } else if (rollNum === 31) {
        name = 'KARTHICK J';
        regNo = `110824104031`;
        parentPhone = '8610795811';
        address = 'No 24';
      }
    }

    const avatar = AVATAR_URLS[idx % AVATAR_URLS.length];

    return {
      id: `stud-${secId}-${idx + 1}`,
      departmentId,
      year,
      section,
      classId: secId,
      regNo,
      fullName: name,
      email: `${name.toLowerCase().replace(' ', '.')}@university.edu`,
      phone,
      parentPhone,
      address,
      avatarUrl: avatar,
    };
  });
};

export const generateStudentsForClass = (secId: string, count: number = 45): Student[] => {
  const isCse = secId.includes('cse');
  const isIt = secId.includes('it');
  const deptId = isCse ? 'dept-cse' : isIt ? 'dept-it' : 'dept-ece';
  const year: AcademicYear = secId.includes('-1-') ? 1 : secId.includes('-2-') ? 2 : secId.includes('-3-') ? 3 : 4;
  const section = secId.endsWith('b') ? 'B' : 'A';
  return generateStudentsForSection(deptId, year, section, count);
};

const REAL_MECH_4_A: Student[] = [
  {
    id: 'stud-sec-4-dept-mech-a-110823114003',
    departmentId: 'dept-mech',
    year: 4,
    section: 'A',
    regNo: '110823114003',
    fullName: 'S Kishore Kumar',
    email: 'kishorekumar16092005@gmail.com',
    phone: '6382623328',
    parentPhone: '8124291622',
    address: 'Kannur amman Kovil Street',
    avatarUrl: AVATAR_URLS[0],
    classId: 'sec-4-dept-mech-a',
  },
  {
    id: 'stud-sec-4-dept-mech-a-110823114006',
    departmentId: 'dept-mech',
    year: 4,
    section: 'A',
    regNo: '110823114006',
    fullName: 'Pavan Babu p',
    email: 'babupavan82@gmail.com',
    phone: '9360693701',
    parentPhone: '9790771900',
    address: '50/132 parasuram street',
    avatarUrl: AVATAR_URLS[1],
    classId: 'sec-4-dept-mech-a',
  },
  {
    id: 'stud-sec-4-dept-mech-a-110823114301',
    departmentId: 'dept-mech',
    year: 4,
    section: 'A',
    regNo: '110823114301',
    fullName: 'Abishake M',
    email: 'abishakem361@gmail.com',
    phone: '6374060742',
    parentPhone: '6374060742',
    address: '69/5, PE KOIL NORTH M',
    avatarUrl: AVATAR_URLS[2],
    classId: 'sec-4-dept-mech-a',
  },
  {
    id: 'stud-sec-4-dept-mech-a-110823114304',
    departmentId: 'dept-mech',
    year: 4,
    section: 'A',
    regNo: '110823114304',
    fullName: 'PUGALENDRAN C',
    email: 'pugalselva123@gmail.com',
    phone: '9943788219',
    parentPhone: '9943788219',
    address: 'Ramanathapuram district',
    avatarUrl: AVATAR_URLS[3],
    classId: 'sec-4-dept-mech-a',
  },
];

const REAL_MECH_3_A: Student[] = [
  {
    id: 'stud-sec-3-dept-mech-a-110824114002',
    departmentId: 'dept-mech',
    year: 3,
    section: 'A',
    regNo: '110824114002',
    fullName: 'Iniyavan E',
    email: 'iniyaustin8082@gmail.com',
    phone: '7010623072',
    parentPhone: '7010623072',
    address: 'Seethanjeri, Uthukottai, Tiruvallur',
    avatarUrl: AVATAR_URLS[4],
    classId: 'sec-3-dept-mech-a',
  },
  {
    id: 'stud-sec-3-dept-mech-a-110824114302',
    departmentId: 'dept-mech',
    year: 3,
    section: 'A',
    regNo: '110824114302',
    fullName: 'D V VIJAY VARMA',
    email: 'vj8123vishnu@gmail.com',
    phone: '7470843979',
    parentPhone: '7470642226',
    address: 'No.98 Sabarish Garden',
    avatarUrl: AVATAR_URLS[5],
    classId: 'sec-3-dept-mech-a',
  },
];

const REAL_MECH_3_E: Student[] = [
  {
    id: 'stud-sec-3-dept-mech-e-110824114006',
    departmentId: 'dept-mech',
    year: 3,
    section: 'E',
    regNo: '110824114006',
    fullName: 'Srisairam',
    email: 'srisairamsrisairam2006@gmail.com',
    phone: '9566901758',
    parentPhone: '9841580265',
    address: 'Sivasakthi Street srivsar',
    avatarUrl: AVATAR_URLS[6],
    classId: 'sec-3-dept-mech-e',
  },
];

const REAL_MECH_2_A: Student[] = [
  {
    id: 'stud-sec-2-dept-mech-a-110825114002',
    departmentId: 'dept-mech',
    year: 2,
    section: 'A',
    regNo: '110825114002',
    fullName: 'BALASINGAM P',
    email: 'balasingam4576@gmail.com',
    phone: '8778134938',
    parentPhone: '9600175767',
    address: '4/974, Podaiyur ma, Cuddalore',
    avatarUrl: AVATAR_URLS[7],
    classId: 'sec-2-dept-mech-a',
  },
];

const REAL_MECH_2_E: Student[] = [
  {
    id: 'stud-sec-2-dept-mech-e-110825114006',
    departmentId: 'dept-mech',
    year: 2,
    section: 'E',
    regNo: '110825114006',
    fullName: 'LATHIKA M',
    email: 'lathikamurugan2607@gmail.com',
    phone: '7604960463',
    parentPhone: '8838322115',
    address: '400/ A vanmathi nagar k',
    avatarUrl: AVATAR_URLS[0],
    classId: 'sec-2-dept-mech-e',
  },
];

export const INITIAL_STUDENTS_MAP: Record<string, Student[]> = {
  // Real Google Sheets MECH Rosters
  'sec-4-dept-mech-a': REAL_MECH_4_A,
  'sec-4-mech-a': REAL_MECH_4_A,
  'cls-4-mech-a': REAL_MECH_4_A,

  'sec-3-dept-mech-a': REAL_MECH_3_A,
  'sec-3-mech-a': REAL_MECH_3_A,
  'cls-3-mech-a': REAL_MECH_3_A,

  'sec-3-dept-mech-e': REAL_MECH_3_E,
  'sec-3-mech-e': REAL_MECH_3_E,
  'cls-3-mech-e': REAL_MECH_3_E,

  'sec-2-dept-mech-a': REAL_MECH_2_A,
  'sec-2-mech-a': REAL_MECH_2_A,
  'cls-2-mech-a': REAL_MECH_2_A,

  'sec-2-dept-mech-e': REAL_MECH_2_E,
  'sec-2-mech-e': REAL_MECH_2_E,
  'cls-2-mech-e': REAL_MECH_2_E,

  // CSE
  'sec-3-cse-a': generateStudentsForSection('dept-cse', 3, 'A', 45),
  'sec-3-dept-cse-a': generateStudentsForSection('dept-cse', 3, 'A', 45),
  'sec-3-cse-b': generateStudentsForSection('dept-cse', 3, 'B', 42),
  'sec-2-cse-a': generateStudentsForSection('dept-cse', 2, 'A', 45),
  'sec-1-cse-a': generateStudentsForSection('dept-cse', 1, 'A', 45),
  // Legacy aliases
  'cls-3-cse-a': generateStudentsForSection('dept-cse', 3, 'A', 45),
  'cls-3-cse-b': generateStudentsForSection('dept-cse', 3, 'B', 42),
  'cls-2-cse-a': generateStudentsForSection('dept-cse', 2, 'A', 45),
  'cls-1-cse-a': generateStudentsForSection('dept-cse', 1, 'A', 45),
};

export const INITIAL_PAST_SESSIONS: AttendanceSession[] = [
  {
    id: 'sess-today-1',
    facultyId: 'fac-101',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    classId: 'sec-3-cse-a',
    className: 'Section A',
    sessionDate: new Date().toISOString().split('T')[0],
    timeSlot: '10:05 AM',
    status: 'completed',
    academicStatus: 'SUBMITTED',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 41,
    absentCount: 4,
    odCount: 0,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    records: [
      { id: 'rec-1', sessionId: 'sess-today-1', studentId: 'stud-sec-3-cse-a-2', status: 'A', remarks: 'Unexcused', markedAt: new Date().toISOString() },
      { id: 'rec-2', sessionId: 'sess-today-1', studentId: 'stud-sec-3-cse-a-7', status: 'A', remarks: 'Fever', markedAt: new Date().toISOString() },
      { id: 'rec-3', sessionId: 'sess-today-1', studentId: 'stud-sec-3-cse-a-18', status: 'A', markedAt: new Date().toISOString() },
      { id: 'rec-4', sessionId: 'sess-today-1', studentId: 'stud-sec-3-cse-a-29', status: 'A', markedAt: new Date().toISOString() },
    ],
  },
  {
    id: 'sess-today-2',
    facultyId: 'fac-101',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    classId: 'sec-2-cse-a',
    className: 'Section A',
    sessionDate: new Date().toISOString().split('T')[0],
    timeSlot: '11:30 AM',
    status: 'completed',
    academicStatus: 'SUBMITTED',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 39,
    absentCount: 6,
    odCount: 0,
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    records: [],
  },
  {
    id: 'sess-past-1',
    facultyId: 'fac-101',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    classId: 'sec-3-cse-a',
    className: 'Section A',
    sessionDate: '2026-09-22',
    timeSlot: '10:00 AM',
    status: 'completed',
    academicStatus: 'FINAL',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 43,
    absentCount: 2,
    odCount: 0,
    createdAt: '2026-09-22T10:05:00Z',
    updatedAt: '2026-09-22T10:05:00Z',
    records: [],
  },
  {
    id: 'sess-past-2',
    facultyId: 'fac-101',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'B',
    classId: 'sec-3-cse-b',
    className: 'Section B',
    sessionDate: '2026-09-21',
    timeSlot: '02:00 PM',
    status: 'completed',
    academicStatus: 'FINAL',
    syncStatus: 'SYNCED',
    totalStudents: 42,
    presentCount: 38,
    absentCount: 4,
    odCount: 0,
    createdAt: '2026-09-21T14:05:00Z',
    updatedAt: '2026-09-21T14:05:00Z',
    records: [],
  },
];
