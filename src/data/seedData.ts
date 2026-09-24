import { Department, SectionItem, Student, FacultyProfile, AttendanceSession, AcademicYear } from '../types/attendance';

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
  {
    id: 'dept-cse',
    name: 'Computer Science & Engineering',
    code: 'CSE',
    deptCode: '104',
    icon: 'laptop-outline',
    color: '#3B82F6',
  },
  {
    id: 'dept-it',
    name: 'Information Technology',
    code: 'IT',
    deptCode: '205',
    icon: 'globe-outline',
    color: '#8B5CF6',
  },
  {
    id: 'dept-ece',
    name: 'Electronics & Communication',
    code: 'ECE',
    deptCode: '106',
    icon: 'hardware-chip-outline',
    color: '#EC4899',
  },
  {
    id: 'dept-eee',
    name: 'Electrical & Electronics Engineering',
    code: 'EEE',
    deptCode: '105',
    icon: 'flash-outline',
    color: '#EAB308',
  },
  {
    id: 'dept-aiml',
    name: 'Artificial Intelligence & ML',
    code: 'AIML',
    deptCode: '243',
    icon: 'bulb-outline',
    color: '#06B6D4',
  },
  {
    id: 'dept-aids',
    name: 'Artificial Intelligence & DS',
    code: 'AIDS',
    deptCode: '244',
    icon: 'analytics-outline',
    color: '#14B8A6',
  },
  {
    id: 'dept-eni',
    name: 'Electronics & Instrumentation',
    code: 'E&I',
    deptCode: '107',
    icon: 'speedometer-outline',
    color: '#6366F1',
  },
  {
    id: 'dept-mech',
    name: 'Mechanical Engineering',
    code: 'MECH',
    deptCode: '114',
    icon: 'cog-outline',
    color: '#F59E0B',
  },
  {
    id: 'dept-civil',
    name: 'Civil Engineering',
    code: 'CIVIL',
    deptCode: '103',
    icon: 'construct-outline',
    color: '#10B981',
  },
  {
    id: 'dept-aero',
    name: 'Aeronautical Engineering',
    code: 'AERO',
    deptCode: '101',
    icon: 'airplane-outline',
    color: '#64748B',
  },
];

export const INITIAL_SECTIONS: SectionItem[] = [
  // 1st Year
  { id: 'sec-1-cse-a', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section A', section: 'A', year: 1, studentCount: 45 },
  { id: 'sec-1-cse-b', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section B', section: 'B', year: 1, studentCount: 42 },
  { id: 'sec-1-it-a', departmentId: 'dept-it', departmentCode: 'IT', name: 'Section A', section: 'A', year: 1, studentCount: 40 },
  { id: 'sec-1-ece-a', departmentId: 'dept-ece', departmentCode: 'ECE', name: 'Section A', section: 'A', year: 1, studentCount: 44 },

  // 2nd Year
  { id: 'sec-2-cse-a', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section A', section: 'A', year: 2, studentCount: 45 },
  { id: 'sec-2-cse-b', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section B', section: 'B', year: 2, studentCount: 42 },
  { id: 'sec-2-it-a', departmentId: 'dept-it', departmentCode: 'IT', name: 'Section A', section: 'A', year: 2, studentCount: 40 },
  { id: 'sec-2-mech-a', departmentId: 'dept-mech', departmentCode: 'MECH', name: 'Section A', section: 'A', year: 2, studentCount: 45 },

  // 3rd Year (Primary Demo Batch)
  { id: 'sec-3-cse-a', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section A', section: 'A', year: 3, studentCount: 45 },
  { id: 'sec-3-cse-b', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section B', section: 'B', year: 3, studentCount: 42 },
  { id: 'sec-3-it-a', departmentId: 'dept-it', departmentCode: 'IT', name: 'Section A', section: 'A', year: 3, studentCount: 38 },
  { id: 'sec-3-ece-a', departmentId: 'dept-ece', departmentCode: 'ECE', name: 'Section A', section: 'A', year: 3, studentCount: 44 },

  // 4th Year
  { id: 'sec-4-cse-a', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section A', section: 'A', year: 4, studentCount: 40 },
  { id: 'sec-4-cse-b', departmentId: 'dept-cse', departmentCode: 'CSE', name: 'Section B', section: 'B', year: 4, studentCount: 38 },
  { id: 'sec-4-it-a', departmentId: 'dept-it', departmentCode: 'IT', name: 'Section A', section: 'A', year: 4, studentCount: 36 },
];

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
  const prefix = departmentId.includes('cse') ? '104' : departmentId.includes('it') ? '205' : '106';
  const yearDigit = year === 1 ? '24' : year === 2 ? '23' : year === 3 ? '22' : '21';
  const secId = `sec-${year}-${departmentId}-${section.toLowerCase()}`;

  return Array.from({ length: count }, (_, idx) => {
    const regNumStr = (idx + 1).toString().padStart(3, '0');
    let name = STUDENT_NAMES[idx % STUDENT_NAMES.length];
    let regNo = `1108${yearDigit}${prefix}${regNumStr}`;
    let phone = `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`;
    let parentPhone = `+91 94${Math.floor(10000000 + Math.random() * 90000000)}`;
    let address = SAMPLE_ADDRESSES[idx % SAMPLE_ADDRESSES.length];

    // Seed real student responses if CSE Year 2/1 Section A
    if (departmentId.includes('cse') && section === 'A') {
      if (idx === 0) {
        name = 'DEEPAK S';
        regNo = '110824104010';
        phone = '9342238936';
        parentPhone = '9360650541';
        address = '2, Samiyar Street, Gandhinagar, Avadi, Chennai -600054';
      } else if (idx === 1) {
        name = 'KARTHICK J';
        regNo = '110824104031';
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

export const INITIAL_STUDENTS_MAP: Record<string, Student[]> = {
  'sec-3-cse-a': generateStudentsForSection('dept-cse', 3, 'A', 45),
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
    totalStudents: 45,
    presentCount: 41,
    absentCount: 4,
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
    totalStudents: 45,
    presentCount: 39,
    absentCount: 6,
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
    totalStudents: 45,
    presentCount: 43,
    absentCount: 2,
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
    totalStudents: 42,
    presentCount: 38,
    absentCount: 4,
    createdAt: '2026-09-21T14:05:00Z',
    updatedAt: '2026-09-21T14:05:00Z',
    records: [],
  },
];
