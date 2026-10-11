/**
 * =============================================================================
 * PRISMA DATABASE SEED — Phase 3: Full Reference Data
 * Idempotent: safe to run multiple times. No duplicates created.
 * Password for all dev accounts: Password@123
 * =============================================================================
 */

import { PrismaClient, SystemRole, MembershipStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = 'Password@123';
const HASH = bcrypt.hashSync(DEFAULT_PASSWORD, 10);

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

const departments = [
  { id: 'dept-cse',  name: 'Computer Science & Engineering',     code: 'CSE',         deptCode: '104', icon: 'laptop-outline',        color: '#3B82F6' },
  { id: 'dept-it',   name: 'Information Technology',             code: 'IT',          deptCode: '205', icon: 'globe-outline',          color: '#8B5CF6' },
  { id: 'dept-ece',  name: 'Electronics & Communication',        code: 'ECE',         deptCode: '106', icon: 'hardware-chip-outline',  color: '#EC4899' },
  { id: 'dept-eee',  name: 'Electrical & Electronics',           code: 'EEE',         deptCode: '105', icon: 'flash-outline',          color: '#EAB308' },
  { id: 'dept-aiml', name: 'Artificial Intelligence & ML',       code: 'AIML',        deptCode: '243', icon: 'bulb-outline',           color: '#06B6D4' },
  { id: 'dept-aids', name: 'Artificial Intelligence & DS',       code: 'AIDS',        deptCode: '244', icon: 'analytics-outline',      color: '#14B8A6' },
  { id: 'dept-eni',  name: 'Electronics & Instrumentation',      code: 'E&I',         deptCode: '107', icon: 'speedometer-outline',    color: '#6366F1' },
  { id: 'dept-mech', name: 'Mechanical Engineering',             code: 'MECH',        deptCode: '114', icon: 'cog-outline',            color: '#F59E0B' },
  { id: 'dept-civil',name: 'Civil Engineering',                  code: 'CIVIL',       deptCode: '103', icon: 'construct-outline',      color: '#10B981' },
  { id: 'dept-aero', name: 'Aeronautical Engineering',           code: 'AERONAUTICAL',deptCode: '101', icon: 'airplane-outline',       color: '#64748B' },
];

type AccountSeed = {
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  systemRole: SystemRole;
  homeDepartmentId: string | null;
  designation: string;
  qualification: string;
  membershipStatus: MembershipStatus;
};

const accounts: AccountSeed[] = [
  { staffId: 'ADM001', fullName: 'Dr. S. Rajendra Prasad', email: 'principal@university.edu', phone: '+91 94440 12345', systemRole: 'PRINCIPAL', homeDepartmentId: null, designation: 'Principal & Chief Academic Officer', qualification: 'Ph.D in Systems Engineering', membershipStatus: 'APPROVED' },
  { staffId: 'HOD001', fullName: 'Dr. K. Meenakshi', email: 'hod.cse@university.edu', phone: '+91 98401 23456', systemRole: 'HOD', homeDepartmentId: 'dept-cse', designation: 'Professor & Head of Department', qualification: 'Ph.D in Computer Science & Engineering', membershipStatus: 'APPROVED' },
  { staffId: 'FAC001', fullName: 'Prof. S. Arun Kumar', email: 'arun.kumar@university.edu', phone: '+91 97890 34567', systemRole: 'FACULTY', homeDepartmentId: 'dept-cse', designation: 'Assistant Professor (Senior Grade)', qualification: 'M.E., Ph.D (Pursuing)', membershipStatus: 'APPROVED' },
  { staffId: 'CC001',  fullName: 'Prof. T. Priya', email: 'priya.t@university.edu', phone: '+91 98765 43210', systemRole: 'FACULTY', homeDepartmentId: 'dept-cse', designation: 'Associate Professor', qualification: 'M.Tech, Ph.D in Computer Science', membershipStatus: 'APPROVED' },
  { staffId: 'PENDING001', fullName: 'Dr. V. Anand', email: 'anand.v@university.edu', phone: '+91 99999 11111', systemRole: 'FACULTY', homeDepartmentId: 'dept-cse', designation: 'Assistant Professor', qualification: 'Ph.D in AI', membershipStatus: 'PENDING' },
];

const classes = [
  { id: 'class-cse-1-a', departmentId: 'dept-cse', year: 1, section: 'A', label: 'CSE I-A',   room: 'Hall 101',  capacity: 50 },
  { id: 'class-cse-1-b', departmentId: 'dept-cse', year: 1, section: 'B', label: 'CSE I-B',   room: 'Hall 102',  capacity: 50 },
  { id: 'class-cse-2-a', departmentId: 'dept-cse', year: 2, section: 'A', label: 'CSE II-A',  room: 'Hall 201',  capacity: 50 },
  { id: 'class-cse-2-b', departmentId: 'dept-cse', year: 2, section: 'B', label: 'CSE II-B',  room: 'Hall 202',  capacity: 50 },
  { id: 'class-cse-3-a', departmentId: 'dept-cse', year: 3, section: 'A', label: 'CSE III-A', room: 'Hall 301',  capacity: 50 },
  { id: 'class-cse-3-b', departmentId: 'dept-cse', year: 3, section: 'B', label: 'CSE III-B', room: 'Hall 302',  capacity: 50 },
  { id: 'class-cse-4-a', departmentId: 'dept-cse', year: 4, section: 'A', label: 'CSE IV-A',  room: 'Lab CSE-1', capacity: 50 },
  { id: 'class-cse-4-b', departmentId: 'dept-cse', year: 4, section: 'B', label: 'CSE IV-B',  room: 'Lab CSE-2', capacity: 50 },
];

const subjects = [
  { id: 'subj-cs8492', departmentId: 'dept-cse', code: 'CS8492', name: 'Database Management Systems',       isLab: false, semester: 5 },
  { id: 'subj-cs8451', departmentId: 'dept-cse', code: 'CS8451', name: 'Operating Systems',                isLab: false, semester: 5 },
  { id: 'subj-cs8461', departmentId: 'dept-cse', code: 'CS8461', name: 'Operating Systems Laboratory',     isLab: true,  semester: 5 },
  { id: 'subj-ec8393', departmentId: 'dept-ece', code: 'EC8393', name: 'Computer Architecture & Networks', isLab: false, semester: 3 },
  { id: 'subj-cs8791', departmentId: 'dept-cse', code: 'CS8791', name: 'Cloud Architecture & DevOps',      isLab: false, semester: 7 },
];

// Teaching assignments: staffId here refers to the DB staffId field ('FAC001', 'CC001')
const teachingAssignments = [
  { id: 'asg-arun-p1',  staffSeedId: 'FAC001', classId: 'class-cse-3-a', subjectId: 'subj-cs8492', periodId: 'P1', dayOfWeek: 'Monday', room: 'Hall 301' },
  { id: 'asg-arun-p2',  staffSeedId: 'FAC001', classId: 'class-cse-2-a', subjectId: 'subj-ec8393', periodId: 'P2', dayOfWeek: 'Monday', room: 'Hall 201' },
  { id: 'asg-arun-p4',  staffSeedId: 'FAC001', classId: 'class-cse-4-a', subjectId: 'subj-cs8791', periodId: 'P4', dayOfWeek: 'Monday', room: 'Hall 401' },
  { id: 'asg-priya-p1', staffSeedId: 'CC001',  classId: 'class-cse-3-a', subjectId: 'subj-cs8451', periodId: 'P1', dayOfWeek: 'Monday', room: 'Hall 301' },
  { id: 'asg-priya-p3', staffSeedId: 'CC001',  classId: 'class-cse-3-a', subjectId: 'subj-cs8461', periodId: 'P3', dayOfWeek: 'Monday', room: 'Lab CSE-1' },
];

const STUDENT_NAMES = [
  'Aarav Sharma',    'Ananya Patel',    'Rohan Verma',      'Isha Deshmukh',
  'Aditya Nair',     'Pooja Iyer',      'Vikram Malhotra',  'Sneha Kulkarni',
  'Kabir Sengupta',  'Deepak S',        'Arjun Reddy',      'Kavya Pillai',
  'Siddharth Roy',   'Tanvi Mehta',     'Varun Rao',        'Meera Bhatt',
  'Rishi Kapoor',    'Avani Gupta',     'Karan Singhania',  'Nisha Aggarwal',
  'Devendra Chouhan','Rhea Bansal',     'Harsh Vardhan',    'Shreya Saxena',
  'Yashvardhan Jain','Anika Nambiar',   'Gaurav Tiwari',    'Simran Kaur',
  'Manish Pandey',   'Priyanka Das',    'Karthick J',       'Rupal Mishra',
  'Aman Tripathi',   'Sakshi Goel',     'Tarun Mittal',     'Neha Soni',
  'Prateek Shukla',  'Zoya Khan',       'Sameer Quadri',    'Payal Sethi',
  'Kartik Anand',    'Deepika Rajput',  'Bhavesh Parmar',   'Komal Trivedi',
  'Chirag Chawla',
];

function generateStudents(classId: string, count = 45) {
  return Array.from({ length: count }, (_, idx) => {
    const name = STUDENT_NAMES[idx % STUDENT_NAMES.length];
    const safeEmail = `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}.${classId.replace('class-', '')}@university.edu`;
    const regSuffix = (idx + 1).toString().padStart(3, '0');
    return {
      // id omitted — Postgres auto-generates a UUID via @default(uuid())
      regNo:       `${classId.replace('class-', '').replace(/-/g, '').toUpperCase()}-${regSuffix}`,
      fullName:    name,
      email:       safeEmail,
      phone:       `+91 98${String(10000000 + idx).padStart(8, '0')}`,
      parentPhone: `+91 94${String(20000000 + idx).padStart(8, '0')}`,
      address:     'Chennai, Tamil Nadu - 600001',
    };
  });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('🌱 Starting Phase 3 seed (full reference data)...');

  // 1. Departments
  for (const dept of departments) {
    await prisma.department.upsert({
      where: { id: dept.id },
      update: { name: dept.name, code: dept.code, deptCode: dept.deptCode, icon: dept.icon, color: dept.color },
      create: dept,
    });
  }
  console.log(`  ✓ ${departments.length} departments`);

  // 2. Staff Accounts + Memberships
  for (const acc of accounts) {
    await prisma.staffAccount.upsert({
      where:  { staffId: acc.staffId },
      update: { fullName: acc.fullName, email: acc.email, phone: acc.phone, passwordHash: HASH, systemRole: acc.systemRole, homeDepartmentId: acc.homeDepartmentId, designation: acc.designation, qualification: acc.qualification, isActive: true },
      create: { staffId: acc.staffId, fullName: acc.fullName, email: acc.email, phone: acc.phone, passwordHash: HASH, systemRole: acc.systemRole, homeDepartmentId: acc.homeDepartmentId, designation: acc.designation, qualification: acc.qualification, isActive: true },
    });
    if (acc.homeDepartmentId) {
      const dbStaff = await prisma.staffAccount.findUnique({ where: { staffId: acc.staffId } });
      if (dbStaff) {
        const existing = await prisma.departmentMembership.findFirst({ where: { staffId: dbStaff.id, departmentId: acc.homeDepartmentId } });
        if (!existing) {
          await prisma.departmentMembership.create({ data: { staffId: dbStaff.id, departmentId: acc.homeDepartmentId, status: acc.membershipStatus } });
        } else if (existing.status !== acc.membershipStatus) {
          await prisma.departmentMembership.update({ where: { id: existing.id }, data: { status: acc.membershipStatus } });
        }
      }
    }
  }
  console.log(`  ✓ ${accounts.length} staff accounts`);

  // 3. Academic Classes
  for (const cls of classes) {
    await prisma.academicClass.upsert({
      where: { id: cls.id },
      update: { departmentId: cls.departmentId, year: cls.year, section: cls.section, label: cls.label, room: cls.room, capacity: cls.capacity },
      create: { ...cls, isActive: true },
    });
  }
  console.log(`  ✓ ${classes.length} academic classes`);

  // 4. Subjects
  for (const subj of subjects) {
    await prisma.subject.upsert({
      where: { id: subj.id },
      update: { name: subj.name, code: subj.code, isLab: subj.isLab, semester: subj.semester },
      create: subj,
    });
  }
  console.log(`  ✓ ${subjects.length} subjects`);

  // 5. Teaching Assignments (resolve staffSeedId → DB UUID)
  for (const asg of teachingAssignments) {
    const staff = await prisma.staffAccount.findUnique({ where: { staffId: asg.staffSeedId } });
    if (!staff) { console.warn(`  ⚠ Staff not found: ${asg.staffSeedId}`); continue; }
    await prisma.facultyTeachingAssignment.upsert({
      where:  { id: asg.id },
      update: { staffId: staff.id, classId: asg.classId, subjectId: asg.subjectId, periodId: asg.periodId, dayOfWeek: asg.dayOfWeek, room: asg.room, isActive: true },
      create: { id: asg.id, staffId: staff.id, classId: asg.classId, subjectId: asg.subjectId, periodId: asg.periodId, dayOfWeek: asg.dayOfWeek, room: asg.room, isActive: true },
    });
  }
  console.log(`  ✓ ${teachingAssignments.length} teaching assignments`);

  // 6. CC Assignment: Prof. T. Priya → class-cse-3-a
  const ccStaff  = await prisma.staffAccount.findUnique({ where: { staffId: 'CC001' } });
  const hodStaff = await prisma.staffAccount.findUnique({ where: { staffId: 'HOD001' } });
  if (ccStaff && hodStaff) {
    const existingCC = await prisma.classCoordinatorAssignment.findFirst({
      where: { staffId: ccStaff.id, classId: 'class-cse-3-a', isActive: true },
    });
    if (!existingCC) {
      await prisma.classCoordinatorAssignment.create({
        data: { staffId: ccStaff.id, classId: 'class-cse-3-a', assignedBy: hodStaff.id, isActive: true },
      });
      console.log('  ✓ CC assignment created: Prof. T. Priya → CSE III-A');
    } else {
      console.log('  ✓ CC assignment exists: Prof. T. Priya → CSE III-A');
    }
  }

  // 7. Students + Memberships
  const rosterClasses = ['class-cse-3-a', 'class-cse-3-b', 'class-cse-2-a'];
  let newStudents = 0; let newMemberships = 0;
  for (const classId of rosterClasses) {
    const studentList = generateStudents(classId, 45);
    for (const stud of studentList) {
      // Upsert by regNo (unique); id is auto-generated UUID by Postgres
      const dbStudent = await prisma.student.upsert({
        where:  { regNo: stud.regNo },
        update: { fullName: stud.fullName, phone: stud.phone, parentPhone: stud.parentPhone, address: stud.address },
        create: { regNo: stud.regNo, fullName: stud.fullName, email: stud.email, phone: stud.phone, parentPhone: stud.parentPhone, address: stud.address, isActive: true },
      });
      newStudents++;
      const existingMem = await prisma.studentClassMembership.findFirst({ where: { studentId: dbStudent.id, classId, isActive: true } });
      if (!existingMem) {
        await prisma.studentClassMembership.create({
          data: { studentId: dbStudent.id, classId, isActive: true, joinedAt: new Date('2026-06-01'), changeReason: 'INITIAL_ENROLL' },
        });
        newMemberships++;
      }
    }
  }
  console.log(`  ✓ ${newStudents} students, ${newMemberships} memberships created`);

  // Summary
  const [staffCount, deptCount, classCount, subjCount, studCount, memCount] = await Promise.all([
    prisma.staffAccount.count(), prisma.department.count(), prisma.academicClass.count(),
    prisma.subject.count(), prisma.student.count(), prisma.studentClassMembership.count(),
  ]);
  console.log(`\n✅ Seed complete.`);
  console.log(`   Depts: ${deptCount} | Staff: ${staffCount} | Classes: ${classCount} | Subjects: ${subjCount}`);
  console.log(`   Students: ${studCount} | Memberships: ${memCount}`);
  console.log('   Default password for all dev accounts: Password@123');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
