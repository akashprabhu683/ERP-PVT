/**
 * =============================================================================
 * DEVELOPMENT & TEST SEED DATA (Non-Production)
 * Seed data matching the Phase 8 specification and existing frontend mocks
 * =============================================================================
 */

import bcrypt from 'bcryptjs';

export interface SeedDepartment {
  id: string;
  name: string;
  code: string;
  deptCode: string;
  icon: string;
  color: string;
}

export const SEED_DEPARTMENTS: SeedDepartment[] = [
  { id: 'dept-cse', name: 'Computer Science & Engineering', code: 'CSE', deptCode: '104', icon: 'laptop-outline', color: '#3B82F6' },
  { id: 'dept-it', name: 'Information Technology', code: 'IT', deptCode: '205', icon: 'globe-outline', color: '#8B5CF6' },
  { id: 'dept-ece', name: 'Electronics & Communication', code: 'ECE', deptCode: '106', icon: 'hardware-chip-outline', color: '#EC4899' },
  { id: 'dept-eee', name: 'Electrical & Electronics', code: 'EEE', deptCode: '105', icon: 'flash-outline', color: '#EAB308' },
  { id: 'dept-aiml', name: 'Artificial Intelligence & ML', code: 'AIML', deptCode: '243', icon: 'bulb-outline', color: '#06B6D4' },
  { id: 'dept-aids', name: 'Artificial Intelligence & DS', code: 'AIDS', deptCode: '244', icon: 'analytics-outline', color: '#14B8A6' },
  { id: 'dept-eni', name: 'Electronics & Instrumentation', code: 'E&I', deptCode: '107', icon: 'speedometer-outline', color: '#6366F1' },
  { id: 'dept-mech', name: 'Mechanical Engineering', code: 'MECH', deptCode: '114', icon: 'cog-outline', color: '#F59E0B' },
  { id: 'dept-civil', name: 'Civil Engineering', code: 'CIVIL', deptCode: '103', icon: 'construct-outline', color: '#10B981' },
  { id: 'dept-aero', name: 'Aeronautical Engineering', code: 'AERONAUTICAL', deptCode: '101', icon: 'airplane-outline', color: '#64748B' },
];

export interface SeedStaff {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  systemRole: 'PRINCIPAL' | 'HOD' | 'FACULTY';
  homeDepartmentId?: string;
  designation: string;
  qualification: string;
  isCC: boolean;
  ccClassId?: string;
  membershipStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
}

// Default development password for all seed accounts: "Password@123"
export const DEFAULT_SEED_PASSWORD = 'Password@123';
const DEFAULT_PASSWORD_HASH = bcrypt.hashSync(DEFAULT_SEED_PASSWORD, 8);
const CC_PASSWORD_HASH = bcrypt.hashSync('Cc@123', 8);
const FACULTY_PASSWORD_HASH = bcrypt.hashSync('Faculty@123', 8);
const HOD_PASSWORD_HASH = bcrypt.hashSync('Hod@123', 8);
const PRINCIPAL_PASSWORD_HASH = bcrypt.hashSync('Principal@123', 8);
const SUPERADMIN_PASSWORD_HASH = bcrypt.hashSync('SuperAdmin@123', 8);

export const SEED_STAFF_ACCOUNTS: SeedStaff[] = [
  // 1. Principal / Admin (Institution-wide Read-Only Oversight)
  {
    id: 'user-principal-001',
    staffId: 'ADM001',
    fullName: 'Dr. S. Rajendra Prasad',
    email: 'principal@college.edu',
    phone: '+91 94440 12345',
    passwordHash: PRINCIPAL_PASSWORD_HASH,
    systemRole: 'PRINCIPAL',
    homeDepartmentId: undefined,
    designation: 'Principal & Chief Academic Officer',
    qualification: 'Ph.D in Systems Engineering',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  {
    id: 'user-principal-alias-001',
    staffId: 'ADM001_UNI',
    fullName: 'Dr. S. Rajendra Prasad',
    email: 'principal@university.edu',
    phone: '+91 94440 12345',
    passwordHash: DEFAULT_PASSWORD_HASH,
    systemRole: 'PRINCIPAL',
    homeDepartmentId: undefined,
    designation: 'Principal & Chief Academic Officer',
    qualification: 'Ph.D in Systems Engineering',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  // 2. HOD - Computer Science & Engineering
  {
    id: 'user-hod-cse-001',
    staffId: 'HOD001',
    fullName: 'Dr. K. Meenakshi',
    email: 'hod.cse@college.edu',
    phone: '+91 98401 23456',
    passwordHash: HOD_PASSWORD_HASH,
    systemRole: 'HOD',
    homeDepartmentId: 'dept-cse',
    designation: 'Professor & Head of Department',
    qualification: 'Ph.D in Computer Science & Engineering',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  {
    id: 'user-hod-cse-alias-001',
    staffId: 'HOD001_UNI',
    fullName: 'Dr. K. Meenakshi',
    email: 'hod.cse@university.edu',
    phone: '+91 98401 23456',
    passwordHash: DEFAULT_PASSWORD_HASH,
    systemRole: 'HOD',
    homeDepartmentId: 'dept-cse',
    designation: 'Professor & Head of Department',
    qualification: 'Ph.D in Computer Science & Engineering',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  // 3. Regular Faculty - Prof. S. Arun Kumar
  {
    id: 'user-faculty-001',
    staffId: 'FAC001',
    fullName: 'Prof. S. Arun Kumar',
    email: 'arun.cse@college.edu',
    phone: '+91 97890 34567',
    passwordHash: FACULTY_PASSWORD_HASH,
    systemRole: 'FACULTY',
    homeDepartmentId: 'dept-cse',
    designation: 'Assistant Professor (Senior Grade)',
    qualification: 'M.E., Ph.D (Pursuing)',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  {
    id: 'user-faculty-alias-001',
    staffId: 'FAC001_UNI',
    fullName: 'Prof. S. Arun Kumar',
    email: 'arun.kumar@university.edu',
    phone: '+91 97890 34567',
    passwordHash: DEFAULT_PASSWORD_HASH,
    systemRole: 'FACULTY',
    homeDepartmentId: 'dept-cse',
    designation: 'Assistant Professor (Senior Grade)',
    qualification: 'M.E., Ph.D (Pursuing)',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  // 4. Class Coordinator - Prof. Punitha (CC for CSE III-A)
  {
    id: 'user-cc-001',
    staffId: 'CC001',
    fullName: 'Prof. Punitha',
    email: 'punitha.cse@college.edu',
    phone: '+91 98765 43210',
    passwordHash: CC_PASSWORD_HASH,
    systemRole: 'FACULTY',
    homeDepartmentId: 'dept-cse',
    designation: 'Assistant Professor & Class Coordinator',
    qualification: 'M.Tech, Ph.D in Computer Science',
    isCC: true,
    ccClassId: 'class-cse-3-a',
    membershipStatus: 'APPROVED',
  },
  {
    id: 'user-cc-alias-001',
    staffId: 'CC001_UNI',
    fullName: 'Prof. T. Priya',
    email: 'priya.t@university.edu',
    phone: '+91 98765 43210',
    passwordHash: DEFAULT_PASSWORD_HASH,
    systemRole: 'FACULTY',
    homeDepartmentId: 'dept-cse',
    designation: 'Associate Professor',
    qualification: 'M.Tech, Ph.D in Computer Science',
    isCC: true,
    ccClassId: 'class-cse-3-a',
    membershipStatus: 'APPROVED',
  },
  // 5. Super Administrator
  {
    id: 'user-superadmin-001',
    staffId: 'SUPER001',
    fullName: 'Super Administrator',
    email: 'superadmin@college.edu',
    phone: '+91 99999 00000',
    passwordHash: SUPERADMIN_PASSWORD_HASH,
    systemRole: 'PRINCIPAL',
    homeDepartmentId: undefined,
    designation: 'Chief ERP System Administrator',
    qualification: 'M.S., Ph.D.',
    isCC: false,
    membershipStatus: 'APPROVED',
  },
  // 6. Pending Membership Faculty (Awaiting HOD approval)
  {
    id: 'user-pending-001',
    staffId: 'PENDING001',
    fullName: 'Dr. V. Anand',
    email: 'anand.v@university.edu',
    phone: '+91 99999 11111',
    passwordHash: DEFAULT_PASSWORD_HASH,
    systemRole: 'FACULTY',
    homeDepartmentId: 'dept-cse',
    designation: 'Assistant Professor',
    qualification: 'Ph.D in AI',
    isCC: false,
    membershipStatus: 'PENDING',
  },
];

export interface SeedClass {
  id: string;
  departmentId: string;
  year: number;
  section: string;
  label: string;
  room: string;
  capacity: number;
}

export const SEED_CLASSES: SeedClass[] = [
  { id: 'class-cse-1-a', departmentId: 'dept-cse', year: 1, section: 'A', label: 'CSE I-A', room: 'Hall 101', capacity: 50 },
  { id: 'class-cse-1-b', departmentId: 'dept-cse', year: 1, section: 'B', label: 'CSE I-B', room: 'Hall 102', capacity: 50 },
  { id: 'class-cse-2-a', departmentId: 'dept-cse', year: 2, section: 'A', label: 'CSE II-A', room: 'Hall 201', capacity: 50 },
  { id: 'class-cse-2-b', departmentId: 'dept-cse', year: 2, section: 'B', label: 'CSE II-B', room: 'Hall 202', capacity: 50 },
  { id: 'class-cse-3-a', departmentId: 'dept-cse', year: 3, section: 'A', label: 'CSE III-A', room: 'Hall 301', capacity: 50 },
  { id: 'class-cse-3-b', departmentId: 'dept-cse', year: 3, section: 'B', label: 'CSE III-B', room: 'Hall 302', capacity: 50 },
  { id: 'class-cse-4-a', departmentId: 'dept-cse', year: 4, section: 'A', label: 'CSE IV-A', room: 'Lab CSE-1', capacity: 50 },
  { id: 'class-cse-4-b', departmentId: 'dept-cse', year: 4, section: 'B', label: 'CSE IV-B', room: 'Lab CSE-2', capacity: 50 },
];

export interface SeedSubject {
  id: string;
  departmentId: string;
  code: string;
  name: string;
  isLab: boolean;
  semester: number;
}

export const SEED_SUBJECTS: SeedSubject[] = [
  { id: 'subj-cs8492', departmentId: 'dept-cse', code: 'CS8492', name: 'Database Management Systems', isLab: false, semester: 5 },
  { id: 'subj-cs8451', departmentId: 'dept-cse', code: 'CS8451', name: 'Operating Systems', isLab: false, semester: 5 },
  { id: 'subj-cs8461', departmentId: 'dept-cse', code: 'CS8461', name: 'Operating Systems Laboratory', isLab: true, semester: 5 },
  { id: 'subj-ec8393', departmentId: 'dept-ece', code: 'EC8393', name: 'Computer Architecture & Networks', isLab: false, semester: 3 },
  { id: 'subj-cs8791', departmentId: 'dept-cse', code: 'CS8791', name: 'Cloud Architecture & DevOps', isLab: false, semester: 7 },
];

export interface SeedTeachingAssignment {
  id: string;
  staffId: string;
  classId: string;
  subjectId: string;
  periodId: string;
  dayOfWeek: string;
  room: string;
}

export const SEED_TEACHING_ASSIGNMENTS: SeedTeachingAssignment[] = [
  { id: 'asg-arun-p1', staffId: 'user-faculty-001', classId: 'class-cse-3-a', subjectId: 'subj-cs8492', periodId: 'P1', dayOfWeek: 'Monday', room: 'Hall 301' },
  { id: 'asg-arun-p2', staffId: 'user-faculty-001', classId: 'class-cse-2-a', subjectId: 'subj-ec8393', periodId: 'P2', dayOfWeek: 'Monday', room: 'Hall 201' },
  { id: 'asg-arun-p4', staffId: 'user-faculty-001', classId: 'class-cse-4-a', subjectId: 'subj-cs8791', periodId: 'P4', dayOfWeek: 'Monday', room: 'Hall 401' },
  { id: 'asg-priya-p1', staffId: 'user-cc-001', classId: 'class-cse-3-a', subjectId: 'subj-cs8451', periodId: 'P1', dayOfWeek: 'Monday', room: 'Hall 301' },
  { id: 'asg-priya-p3', staffId: 'user-cc-001', classId: 'class-cse-3-a', subjectId: 'subj-cs8461', periodId: 'P3', dayOfWeek: 'Monday', room: 'Lab CSE-1' },
];

export interface SeedStudent {
  id: string;
  regNo: string;
  fullName: string;
  email: string;
  phone?: string;
  parentPhone: string;
  address?: string;
}

export const generateSeedStudentsForClass = (classId: string, count: number = 45): SeedStudent[] => {
  const names = [
    'Aarav Sharma', 'Ananya Patel', 'Rohan Verma', 'Isha Deshmukh',
    'Aditya Nair', 'Pooja Iyer', 'Vikram Malhotra', 'Sneha Kulkarni',
    'Kabir Sengupta', 'DEEPAK S', 'Arjun Reddy', 'Kavya Pillai',
    'Siddharth Roy', 'Tanvi Mehta', 'Varun Rao', 'Meera Bhatt',
    'Rishi Kapoor', 'Avani Gupta', 'Karan Singhania', 'Nisha Aggarwal',
    'Devendra Chouhan', 'Rhea Bansal', 'Harsh Vardhan', 'Shreya Saxena',
    'Yashvardhan Jain', 'Anika Nambiar', 'Gaurav Tiwari', 'Simran Kaur',
    'Manish Pandey', 'Priyanka Das', 'KARTHICK J', 'Rupal Mishra',
    'Aman Tripathi', 'Sakshi Goel', 'Tarun Mittal', 'Neha Soni',
    'Prateek Shukla', 'Zoya Khan', 'Sameer Quadri', 'Payal Sethi',
    'Kartik Anand', 'Deepika Rajput', 'Bhavesh Parmar', 'Komal Trivedi',
    'Chirag Chawla',
  ];

  return Array.from({ length: count }, (_, idx) => {
    const rollNum = idx + 1;
    const regNumStr = rollNum.toString().padStart(3, '0');
    const name = names[idx % names.length];
    const regNo = `110824104${regNumStr}`;

    return {
      id: `stud-${classId}-${idx + 1}`,
      regNo,
      fullName: name,
      email: `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@university.edu`,
      phone: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
      parentPhone: `+91 94${Math.floor(10000000 + Math.random() * 90000000)}`,
      address: 'Chennai, Tamil Nadu - 600001',
    };
  });
};
