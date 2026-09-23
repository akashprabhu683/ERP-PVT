import { Department, ClassItem, Student, FacultyProfile, AttendanceSession } from '../types/attendance';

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
    icon: 'laptop-outline',
    color: '#3B82F6',
  },
  {
    id: 'dept-it',
    name: 'Information Technology',
    code: 'IT',
    icon: 'globe-outline',
    color: '#8B5CF6',
  },
  {
    id: 'dept-ece',
    name: 'Electronics & Communication',
    code: 'ECE',
    icon: 'hardware-chip-outline',
    color: '#EC4899',
  },
  {
    id: 'dept-mech',
    name: 'Mechanical Engineering',
    code: 'MECH',
    icon: 'cog-outline',
    color: '#F59E0B',
  },
];

export const INITIAL_CLASSES: ClassItem[] = [
  // 1st Year
  { id: 'cls-1-cse-a', departmentId: 'dept-cse', name: 'Class A', year: 1, studentCount: 45, academicYear: '2026-2027' },
  { id: 'cls-1-cse-b', departmentId: 'dept-cse', name: 'Class B', year: 1, studentCount: 42, academicYear: '2026-2027' },
  { id: 'cls-1-it-a', departmentId: 'dept-it', name: 'Class A', year: 1, studentCount: 40, academicYear: '2026-2027' },
  { id: 'cls-1-ece-a', departmentId: 'dept-ece', name: 'Class A', year: 1, studentCount: 44, academicYear: '2026-2027' },

  // 2nd Year
  { id: 'cls-2-cse-a', departmentId: 'dept-cse', name: 'Class A', year: 2, studentCount: 45, academicYear: '2026-2027' },
  { id: 'cls-2-cse-b', departmentId: 'dept-cse', name: 'Class B', year: 2, studentCount: 42, academicYear: '2026-2027' },
  { id: 'cls-2-it-a', departmentId: 'dept-it', name: 'Class A', year: 2, studentCount: 40, academicYear: '2026-2027' },
  { id: 'cls-2-mech-a', departmentId: 'dept-mech', name: 'Class A', year: 2, studentCount: 45, academicYear: '2026-2027' },

  // 3rd Year (Primary Demo Batch)
  { id: 'cls-3-cse-a', departmentId: 'dept-cse', name: 'Class A', year: 3, studentCount: 45, academicYear: '2026-2027' },
  { id: 'cls-3-cse-b', departmentId: 'dept-cse', name: 'Class B', year: 3, studentCount: 42, academicYear: '2026-2027' },
  { id: 'cls-3-it-a', departmentId: 'dept-it', name: 'Class A', year: 3, studentCount: 38, academicYear: '2026-2027' },
  { id: 'cls-3-ece-a', departmentId: 'dept-ece', name: 'Class A', year: 3, studentCount: 44, academicYear: '2026-2027' },

  // 4th Year
  { id: 'cls-4-cse-a', departmentId: 'dept-cse', name: 'Class A', year: 4, studentCount: 40, academicYear: '2026-2027' },
  { id: 'cls-4-cse-b', departmentId: 'dept-cse', name: 'Class B', year: 4, studentCount: 38, academicYear: '2026-2027' },
  { id: 'cls-4-it-a', departmentId: 'dept-it', name: 'Class A', year: 4, studentCount: 36, academicYear: '2026-2027' },
];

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

export const generateStudentsForClass = (classId: string, count: number = 45): Student[] => {
  const prefix = classId.includes('cse') ? 'CS' : classId.includes('it') ? 'IT' : 'EC';
  const yearDigit = classId.includes('cls-1') ? '24' : classId.includes('cls-2') ? '23' : classId.includes('cls-3') ? '22' : '21';

  return Array.from({ length: count }, (_, idx) => {
    const rollNumStr = (idx + 1).toString().padStart(3, '0');
    const name = STUDENT_NAMES[idx % STUDENT_NAMES.length];
    const avatar = AVATAR_URLS[idx % AVATAR_URLS.length];

    return {
      id: `stud-${classId}-${idx + 1}`,
      classId,
      rollNo: `${yearDigit}${prefix}${rollNumStr}`,
      prnNo: `202${yearDigit}00${rollNumStr}`,
      fullName: name,
      email: `${name.toLowerCase().replace(' ', '.')}@university.edu`,
      phone: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
      parentPhone: `+91 94${Math.floor(10000000 + Math.random() * 90000000)}`,
      avatarUrl: avatar,
    };
  });
};

export const INITIAL_STUDENTS_MAP: Record<string, Student[]> = {
  'cls-3-cse-a': generateStudentsForClass('cls-3-cse-a', 45),
  'cls-3-cse-b': generateStudentsForClass('cls-3-cse-b', 42),
  'cls-2-cse-a': generateStudentsForClass('cls-2-cse-a', 45),
  'cls-1-cse-a': generateStudentsForClass('cls-1-cse-a', 45),
};

export const INITIAL_PAST_SESSIONS: AttendanceSession[] = [
  {
    id: 'sess-today-1',
    facultyId: 'fac-101',
    classId: 'cls-3-cse-a',
    className: 'Class A',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    sessionDate: new Date().toISOString().split('T')[0],
    timeSlot: '10:05 AM',
    status: 'completed',
    totalStudents: 45,
    presentCount: 41,
    absentCount: 4,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    records: [
      { id: 'rec-1', sessionId: 'sess-today-1', studentId: 'stud-cls-3-cse-a-2', status: 'A', remarks: 'Unexcused', markedAt: new Date().toISOString() },
      { id: 'rec-2', sessionId: 'sess-today-1', studentId: 'stud-cls-3-cse-a-7', status: 'A', remarks: 'Fever', markedAt: new Date().toISOString() },
      { id: 'rec-3', sessionId: 'sess-today-1', studentId: 'stud-cls-3-cse-a-18', status: 'A', markedAt: new Date().toISOString() },
      { id: 'rec-4', sessionId: 'sess-today-1', studentId: 'stud-cls-3-cse-a-29', status: 'A', markedAt: new Date().toISOString() },
    ],
  },
  {
    id: 'sess-today-2',
    facultyId: 'fac-101',
    classId: 'cls-2-cse-a',
    className: 'Class A',
    departmentName: 'Computer Science & Engineering',
    year: 2,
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
    classId: 'cls-3-cse-a',
    className: 'Class A',
    departmentName: 'Computer Science & Engineering',
    year: 3,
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
    classId: 'cls-3-cse-b',
    className: 'Class B',
    departmentName: 'Computer Science & Engineering',
    year: 3,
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
