/**
 * mockCCService.ts
 * Centralized mock service for all CC-specific operations.
 * Uses AsyncStorage for persistence across hot-reloads.
 * Business logic lives here — screens stay thin.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CCAssignment,
  ClassMembership,
  TransferRequest,
  TransferStatus,
  CCEditAllowance,
  CCAttendanceEdit,
  ImportedStudentRow,
  ImportSession,
  ImportSessionStatus,
  ImportRowStatus,
  StudentLeaveODRecord,
  ClassTimetableSlot,
} from '../../types/cc';
import { Student, AttendanceRecord, AttendanceStatus, AcademicYear, AttendanceSession } from '../../types/attendance';
import { AttendanceStorage } from '../attendanceStorage';
import { mockTeachingService } from './mockTeachingService';

const KEYS = {
  CC_ASSIGNMENTS: '@campus_cc_assignments_v1',
  MEMBERSHIPS: '@campus_cc_memberships_v1',
  TRANSFERS: '@campus_cc_transfers_v1',
  EDIT_ALLOWANCES: '@campus_cc_edit_allowances_v1',
  IMPORT_SESSIONS: '@campus_cc_import_sessions_v1',
  LEAVE_OD: '@campus_cc_leave_od_v1',
};

// ─── Seed Data ────────────────────────────────────────────────────────────────

export const INITIAL_CC_ASSIGNMENTS: CCAssignment[] = [
  {
    id: 'cc-asg-001',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    classLabel: 'III CSE A',
    sectionId: 'sec-3-dept-cse-a',
    isActive: true,
    assignedAt: '2026-06-01T08:00:00Z',
  },
];

const todayDateStr = new Date().toISOString().split('T')[0];

export const INITIAL_LEAVE_OD_RECORDS: StudentLeaveODRecord[] = [
  {
    id: 'lod-001',
    studentId: 'stud-sec-3-dept-cse-a-10',
    studentName: 'DEEPAK S',
    regNo: '110824104010',
    rollNo: '010',
    sectionId: 'sec-3-dept-cse-a',
    classLabel: 'III CSE A',
    type: 'LEAVE',
    reason: 'Medical Leave - Viral Fever (Doctor Prescription submitted to CC)',
    date: todayDateStr,
    periodsText: 'Full Day (P1 - P7)',
    status: 'APPROVED',
    appliedAt: `${todayDateStr}T07:45:00Z`,
    approvedBy: 'Prof. Punitha (CC)',
  },
  {
    id: 'lod-002',
    studentId: 'stud-sec-3-dept-cse-a-31',
    studentName: 'KARTHICK J',
    regNo: '110824104031',
    rollNo: '031',
    sectionId: 'sec-3-dept-cse-a',
    classLabel: 'III CSE A',
    type: 'OD',
    reason: 'Inter-College Smart India Hackathon Grand Finale at IIT Madras',
    date: todayDateStr,
    periodsText: 'Full Day (P1 - P7)',
    status: 'APPROVED',
    appliedAt: `${todayDateStr}T08:00:00Z`,
    approvedBy: 'Prof. Punitha (CC)',
    notes: 'Official permission sanctioned by Dean of Student Affairs.',
  },
  {
    id: 'lod-003',
    studentId: 'stud-sec-3-dept-cse-a-14',
    studentName: 'Kavitha S',
    regNo: '110824104014',
    rollNo: '014',
    sectionId: 'sec-3-dept-cse-a',
    classLabel: 'III CSE A',
    type: 'OD',
    reason: 'Anna University Zonal Badminton Tournament (Singles Semi-Finals)',
    date: todayDateStr,
    periodsText: 'P3 - P7 (Afternoon)',
    status: 'APPROVED',
    appliedAt: `${todayDateStr}T08:10:00Z`,
    approvedBy: 'Prof. Punitha (CC)',
    notes: 'Physical Education Director certified entry pass.',
  },
  {
    id: 'lod-004',
    studentId: 'stud-sec-3-dept-cse-a-18',
    studentName: 'Rishi Kapoor',
    regNo: '110824104018',
    rollNo: '018',
    sectionId: 'sec-3-dept-cse-a',
    classLabel: 'III CSE A',
    type: 'LEAVE',
    reason: 'Family event out of station with prior parent intimation letter',
    date: todayDateStr,
    periodsText: 'Full Day (P1 - P7)',
    status: 'APPROVED',
    appliedAt: `${todayDateStr}T08:15:00Z`,
    approvedBy: 'Prof. Punitha (CC)',
  },
];

export const INITIAL_CLASS_TIMETABLE: ClassTimetableSlot[] = [
  // Monday Schedule for III CSE A
  {
    id: 'slot-mon-p1',
    periodId: 'P1',
    periodTime: '08:30 - 09:20',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p2',
    periodId: 'P2',
    periodTime: '09:20 - 10:10',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Hall 301',
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p3',
    periodId: 'P3',
    periodTime: '10:25 - 11:15',
    subjectCode: 'CS8461',
    subjectName: 'Operating Systems Laboratory',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Lab CSE-1',
    isLab: true,
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p4',
    periodId: 'P4',
    periodTime: '11:15 - 12:05',
    subjectCode: 'CS8461',
    subjectName: 'Operating Systems Laboratory',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Lab CSE-1',
    isLab: true,
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p5',
    periodId: 'P5',
    periodTime: '12:50 - 13:40',
    subjectCode: 'MA8402',
    subjectName: 'Probability and Queueing Theory',
    facultyName: 'Dr. V. Raman',
    facultyStaffId: 'FAC012',
    room: 'Hall 301',
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p6',
    periodId: 'P6',
    periodTime: '13:40 - 14:30',
    subjectCode: 'CS8494',
    subjectName: 'Software Engineering',
    facultyName: 'Prof. R. Priya',
    facultyStaffId: 'FAC008',
    room: 'Hall 301',
    dayOfWeek: 'Monday',
  },
  {
    id: 'slot-mon-p7',
    periodId: 'P7',
    periodTime: '14:40 - 15:30',
    subjectCode: 'CS8493',
    subjectName: 'Design and Analysis of Algorithms',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Hall 301',
    dayOfWeek: 'Monday',
  },

  // Tuesday Schedule for III CSE A
  {
    id: 'slot-tue-p1',
    periodId: 'P1',
    periodTime: '08:30 - 09:20',
    subjectCode: 'CS8493',
    subjectName: 'Design and Analysis of Algorithms',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Hall 301',
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p2',
    periodId: 'P2',
    periodTime: '09:20 - 10:10',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p3',
    periodId: 'P3',
    periodTime: '10:25 - 11:15',
    subjectCode: 'MA8402',
    subjectName: 'Probability and Queueing Theory',
    facultyName: 'Dr. V. Raman',
    facultyStaffId: 'FAC012',
    room: 'Hall 301',
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p4',
    periodId: 'P4',
    periodTime: '11:15 - 12:05',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Hall 301',
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p5',
    periodId: 'P5',
    periodTime: '12:50 - 13:40',
    subjectCode: 'CS8491',
    subjectName: 'DBMS Laboratory',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Lab CSE-2',
    isLab: true,
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p6',
    periodId: 'P6',
    periodTime: '13:40 - 14:30',
    subjectCode: 'CS8491',
    subjectName: 'DBMS Laboratory',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Lab CSE-2',
    isLab: true,
    dayOfWeek: 'Tuesday',
  },
  {
    id: 'slot-tue-p7',
    periodId: 'P7',
    periodTime: '14:40 - 15:30',
    subjectCode: 'CS8494',
    subjectName: 'Software Engineering',
    facultyName: 'Prof. R. Priya',
    facultyStaffId: 'FAC008',
    room: 'Hall 301',
    dayOfWeek: 'Tuesday',
  },

  // Wednesday Schedule for III CSE A
  {
    id: 'slot-wed-p1',
    periodId: 'P1',
    periodTime: '08:30 - 09:20',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Hall 301',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p2',
    periodId: 'P2',
    periodTime: '09:20 - 10:10',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p3',
    periodId: 'P3',
    periodTime: '10:25 - 11:15',
    subjectCode: 'CS8493',
    subjectName: 'Design and Analysis of Algorithms',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Hall 301',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p4',
    periodId: 'P4',
    periodTime: '11:15 - 12:05',
    subjectCode: 'MA8402',
    subjectName: 'Probability and Queueing Theory',
    facultyName: 'Dr. V. Raman',
    facultyStaffId: 'FAC012',
    room: 'Hall 301',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p5',
    periodId: 'P5',
    periodTime: '12:50 - 13:40',
    subjectCode: 'CS8494',
    subjectName: 'Software Engineering',
    facultyName: 'Prof. R. Priya',
    facultyStaffId: 'FAC008',
    room: 'Hall 301',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p6',
    periodId: 'P6',
    periodTime: '13:40 - 14:30',
    subjectCode: 'HS8461',
    subjectName: 'Professional Communication Seminar',
    facultyName: 'Dr. N. Gayathri',
    facultyStaffId: 'FAC020',
    room: 'Language Lab',
    dayOfWeek: 'Wednesday',
  },
  {
    id: 'slot-wed-p7',
    periodId: 'P7',
    periodTime: '14:40 - 15:30',
    subjectCode: 'LIB8401',
    subjectName: 'Library / Mini Project Discussion',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Central Library',
    dayOfWeek: 'Wednesday',
  },

  // Thursday Schedule for III CSE A
  {
    id: 'slot-thu-p1',
    periodId: 'P1',
    periodTime: '08:30 - 09:20',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p2',
    periodId: 'P2',
    periodTime: '09:20 - 10:10',
    subjectCode: 'CS8493',
    subjectName: 'Design and Analysis of Algorithms',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Hall 301',
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p3',
    periodId: 'P3',
    periodTime: '10:25 - 11:15',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Hall 301',
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p4',
    periodId: 'P4',
    periodTime: '11:15 - 12:05',
    subjectCode: 'CS8494',
    subjectName: 'Software Engineering',
    facultyName: 'Prof. R. Priya',
    facultyStaffId: 'FAC008',
    room: 'Hall 301',
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p5',
    periodId: 'P5',
    periodTime: '12:50 - 13:40',
    subjectCode: 'MA8402',
    subjectName: 'Probability and Queueing Theory',
    facultyName: 'Dr. V. Raman',
    facultyStaffId: 'FAC012',
    room: 'Hall 301',
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p6',
    periodId: 'P6',
    periodTime: '13:40 - 14:30',
    subjectCode: 'CS8481',
    subjectName: 'Algorithms Lab (Competitive Programming)',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Lab CSE-3',
    isLab: true,
    dayOfWeek: 'Thursday',
  },
  {
    id: 'slot-thu-p7',
    periodId: 'P7',
    periodTime: '14:40 - 15:30',
    subjectCode: 'CS8481',
    subjectName: 'Algorithms Lab (Competitive Programming)',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Lab CSE-3',
    isLab: true,
    dayOfWeek: 'Thursday',
  },

  // Friday Schedule for III CSE A
  {
    id: 'slot-fri-p1',
    periodId: 'P1',
    periodTime: '08:30 - 09:20',
    subjectCode: 'MA8402',
    subjectName: 'Probability and Queueing Theory',
    facultyName: 'Dr. V. Raman',
    facultyStaffId: 'FAC012',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p2',
    periodId: 'P2',
    periodTime: '09:20 - 10:10',
    subjectCode: 'CS8494',
    subjectName: 'Software Engineering',
    facultyName: 'Prof. R. Priya',
    facultyStaffId: 'FAC008',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p3',
    periodId: 'P3',
    periodTime: '10:25 - 11:15',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p4',
    periodId: 'P4',
    periodTime: '11:15 - 12:05',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    facultyName: 'Prof. S. Arun Kumar',
    facultyStaffId: 'FAC001',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p5',
    periodId: 'P5',
    periodTime: '12:50 - 13:40',
    subjectCode: 'CS8493',
    subjectName: 'Design and Analysis of Algorithms',
    facultyName: 'Dr. K. Meenakshi',
    facultyStaffId: 'HOD001',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p6',
    periodId: 'P6',
    periodTime: '13:40 - 14:30',
    subjectCode: 'CC8400',
    subjectName: 'Class Coordinator Mentoring & Review Hour',
    facultyName: 'Prof. Punitha',
    facultyStaffId: 'CC001',
    room: 'Hall 301',
    dayOfWeek: 'Friday',
  },
  {
    id: 'slot-fri-p7',
    periodId: 'P7',
    periodTime: '14:40 - 15:30',
    subjectCode: 'SPO8401',
    subjectName: 'Sports & Extra-Curricular Activities',
    facultyName: 'Physical Education Dept',
    facultyStaffId: 'PED001',
    room: 'College Grounds',
    dayOfWeek: 'Friday',
  },
];


// Pre-seeded mock transfer requests (for demo)
const todayStr = new Date().toISOString().split('T')[0];
const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

const INITIAL_TRANSFERS: TransferRequest[] = [
  {
    id: 'txfr-001',
    studentId: 'stud-sec-3-dept-cse-a-5',
    studentName: 'Kavitha S.',
    regNo: '710019104005',
    fromSectionId: 'sec-3-dept-cse-a',
    fromClassLabel: 'CSE III-A',
    fromDepartmentId: 'dept-cse',
    fromYear: 3,
    fromSection: 'A',
    toSectionId: 'sec-3-dept-cse-b',
    toClassLabel: 'CSE III-B',
    toDepartmentId: 'dept-cse',
    toYear: 3,
    toSection: 'B',
    reason: 'Student requested transfer to join sibling\'s section for carpool convenience.',
    status: 'APPROVED',
    requestedBy: 'CC001',
    requestedAt: `${yesterdayStr}T09:00:00Z`,
    reviewedBy: 'Dr. K. Meenakshi (HOD)',
    reviewedAt: `${yesterdayStr}T14:30:00Z`,
    effectiveDate: todayStr,
  },
  {
    id: 'txfr-002',
    studentId: 'stud-sec-3-dept-cse-a-12',
    studentName: 'Arun Raj P.',
    regNo: '710019104012',
    fromSectionId: 'sec-3-dept-cse-a',
    fromClassLabel: 'CSE III-A',
    fromDepartmentId: 'dept-cse',
    fromYear: 3,
    fromSection: 'A',
    toSectionId: 'sec-3-dept-cse-b',
    toClassLabel: 'CSE III-B',
    toDepartmentId: 'dept-cse',
    toYear: 3,
    toSection: 'B',
    reason: 'Timetable conflict with extra-curricular activities managed by Section B coordinator.',
    status: 'PENDING',
    requestedBy: 'CC001',
    requestedAt: `${todayStr}T08:15:00Z`,
  },
  {
    id: 'txfr-003',
    studentId: 'stud-sec-3-dept-cse-a-20',
    studentName: 'Deepika M.',
    regNo: '710019104020',
    fromSectionId: 'sec-3-dept-cse-a',
    fromClassLabel: 'CSE III-A',
    fromDepartmentId: 'dept-cse',
    fromYear: 3,
    fromSection: 'A',
    toSectionId: 'sec-3-dept-cse-b',
    toClassLabel: 'CSE III-B',
    toDepartmentId: 'dept-cse',
    toYear: 3,
    toSection: 'B',
    reason: 'Medical reason — recommended by college counsellor.',
    status: 'REJECTED',
    requestedBy: 'CC001',
    requestedAt: `${yesterdayStr}T11:00:00Z`,
    reviewedBy: 'Dr. K. Meenakshi (HOD)',
    reviewedAt: `${yesterdayStr}T16:00:00Z`,
    rejectionReason: 'Insufficient supporting documentation. Please submit doctor\'s certificate via official portal before re-applying.',
  },
];

// ─── Service Class ─────────────────────────────────────────────────────────────

type Listener = () => void;
const listeners: Set<Listener> = new Set();

class MockCCService {
  private assignments: CCAssignment[] = [];
  private memberships: ClassMembership[] = [];
  private transfers: TransferRequest[] = [];
  private editAllowances: Record<string, CCEditAllowance> = {};
  private importSessions: ImportSession[] = [];
  private leaveODRecords: StudentLeaveODRecord[] = [];
  private initialized = false;

  private notify() {
    listeners.forEach((fn) => fn());
  }

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    try {
      const [asgRaw, memRaw, txfrRaw, allowRaw, impRaw, lodRaw] = await Promise.all([
        AsyncStorage.getItem(KEYS.CC_ASSIGNMENTS),
        AsyncStorage.getItem(KEYS.MEMBERSHIPS),
        AsyncStorage.getItem(KEYS.TRANSFERS),
        AsyncStorage.getItem(KEYS.EDIT_ALLOWANCES),
        AsyncStorage.getItem(KEYS.IMPORT_SESSIONS),
        AsyncStorage.getItem(KEYS.LEAVE_OD),
      ]);
      this.assignments = asgRaw ? JSON.parse(asgRaw) : [...INITIAL_CC_ASSIGNMENTS];
      this.memberships = memRaw ? JSON.parse(memRaw) : [];
      this.transfers = txfrRaw ? JSON.parse(txfrRaw) : [...INITIAL_TRANSFERS];
      this.editAllowances = allowRaw ? JSON.parse(allowRaw) : {};
      this.importSessions = impRaw ? JSON.parse(impRaw) : [];
      this.leaveODRecords = lodRaw ? JSON.parse(lodRaw) : [...INITIAL_LEAVE_OD_RECORDS];
    } catch {
      this.assignments = [...INITIAL_CC_ASSIGNMENTS];
      this.memberships = [];
      this.transfers = [...INITIAL_TRANSFERS];
      this.editAllowances = {};
      this.importSessions = [];
      this.leaveODRecords = [...INITIAL_LEAVE_OD_RECORDS];
    }
    this.initialized = true;
  }

  private async persist(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.setItem(KEYS.CC_ASSIGNMENTS, JSON.stringify(this.assignments)),
        AsyncStorage.setItem(KEYS.MEMBERSHIPS, JSON.stringify(this.memberships)),
        AsyncStorage.setItem(KEYS.TRANSFERS, JSON.stringify(this.transfers)),
        AsyncStorage.setItem(KEYS.EDIT_ALLOWANCES, JSON.stringify(this.editAllowances)),
        AsyncStorage.setItem(KEYS.IMPORT_SESSIONS, JSON.stringify(this.importSessions)),
        AsyncStorage.setItem(KEYS.LEAVE_OD, JSON.stringify(this.leaveODRecords)),
      ]);
      this.notify();
    } catch (e) {
      console.warn('[mockCCService] Persist failed', e);
    }
  }

  // ─── CC Assignments ─────────────────────────────────────────────────────────

  async getAssignmentsForCC(facultyId: string): Promise<CCAssignment[]> {
    await this.initialize();
    return this.assignments.filter((a) => a.facultyId === facultyId && a.isActive);
  }

  async isAuthorizedForSection(facultyId: string, sectionId: string): Promise<boolean> {
    await this.initialize();
    return this.assignments.some(
      (a) => a.facultyId === facultyId && a.sectionId === sectionId && a.isActive
    );
  }

  /**
   * Upsert a CC assignment. Used by HOD service when appointing a new CC.
   * Replaces any existing assignment for the same classLabel.
   */
  async upsertCCAssignment(assignment: CCAssignment): Promise<void> {
    await this.initialize();
    this.assignments = [
      assignment,
      ...this.assignments.filter((a) => a.classLabel !== assignment.classLabel),
    ];
    await this.persist();
  }

  // ─── Class Roster ───────────────────────────────────────────────────────────

  /**
   * Returns students for a section from AttendanceStorage, merged with membership overrides.
   * Membership.isActive = false suppresses the student (deactivated but history preserved).
   */
  async getRosterForSection(sectionId: string): Promise<Array<Student & { membershipActive: boolean; membershipId?: string }>> {
    await this.initialize();

    // Parse the sectionId format: sec-{year}-{deptId}-{section}
    const parts = sectionId.split('-');
    // e.g. sec-3-dept-cse-a  → year=3, deptId=dept-cse, section=A
    const year = parseInt(parts[1]) as AcademicYear;
    const section = parts[parts.length - 1].toUpperCase();
    const deptId = parts.slice(2, parts.length - 1).join('-'); // e.g. dept-cse


    const students = await AttendanceStorage.getStudentsForSection(deptId, year, section);

    return students.map((stu) => {
      const mem = this.memberships.find(
        (m) => m.studentId === stu.id && m.sectionId === sectionId
      );
      return {
        ...stu,
        membershipActive: mem ? mem.isActive : true, // Default = active
        membershipId: mem?.id,
      };
    });
  }

  /**
   * Deactivates a student from active roster (preserves history).
   * Guards: CC must own the section.
   */
  async deactivateStudent(
    facultyId: string,
    sectionId: string,
    studentId: string,
    studentName: string,
    notes?: string
  ): Promise<ClassMembership> {
    await this.initialize();

    const authorized = await this.isAuthorizedForSection(facultyId, sectionId);
    if (!authorized) throw new Error('Permission denied: Not your assigned class.');

    const existing = this.memberships.find(
      (m) => m.studentId === studentId && m.sectionId === sectionId
    );

    if (existing) {
      existing.isActive = false;
      existing.leftAt = new Date().toISOString();
      existing.changeReason = 'CC_DEACTIVATED';
      existing.changedBy = facultyId;
      existing.notes = notes;
      await this.persist();
      return existing;
    }

    // Parse sectionId to get metadata
    const parts = sectionId.split('-');
    const year = parseInt(parts[1]) as AcademicYear;
    const section = parts[parts.length - 1].toUpperCase();
    const deptId = parts.slice(2, parts.length - 1).join('-');

    const asg = this.assignments.find((a) => a.sectionId === sectionId);
    const mem: ClassMembership = {
      id: `mem-${Date.now()}-${studentId}`,
      studentId,
      sectionId,
      classLabel: asg?.classLabel || sectionId,
      departmentId: deptId,
      departmentName: asg?.departmentName || '',
      year,
      section,
      isActive: false,
      joinedAt: new Date(Date.now() - 86400000 * 60).toISOString(), // ~2 months ago
      leftAt: new Date().toISOString(),
      changeReason: 'CC_DEACTIVATED',
      changedBy: facultyId,
      notes,
    };
    this.memberships.push(mem);
    await this.persist();
    return mem;
  }

  /**
   * Re-activates a previously deactivated student.
   */
  async reactivateStudent(
    facultyId: string,
    sectionId: string,
    studentId: string
  ): Promise<void> {
    await this.initialize();
    const authorized = await this.isAuthorizedForSection(facultyId, sectionId);
    if (!authorized) throw new Error('Permission denied: Not your assigned class.');

    const mem = this.memberships.find(
      (m) => m.studentId === studentId && m.sectionId === sectionId
    );
    if (mem) {
      mem.isActive = true;
      mem.leftAt = undefined;
      mem.changeReason = 'CC_ADDED';
      mem.changedBy = facultyId;
      await this.persist();
    }
  }

  /**
   * Adds a new individual student to the section.
   * Guards: CC must own the section. RegNo must be unique within section.
   */
  async addStudentToSection(
    facultyId: string,
    sectionId: string,
    studentData: {
      regNo: string;
      fullName: string;
      email: string;
      phone: string;
      parentPhone: string;
    }
  ): Promise<Student> {
    await this.initialize();
    const authorized = await this.isAuthorizedForSection(facultyId, sectionId);
    if (!authorized) throw new Error('Permission denied: Not your assigned class.');

    // Parse sectionId
    const parts = sectionId.split('-');
    const year = parseInt(parts[1]) as AcademicYear;
    const section = parts[parts.length - 1].toUpperCase();
    const deptId = parts.slice(2, parts.length - 1).join('-');

    const existing = await AttendanceStorage.getStudentsForSection(deptId, year, section);
    const dup = existing.find(
      (s) => s.regNo.replace(/\s/g, '').toUpperCase() === studentData.regNo.replace(/\s/g, '').toUpperCase()
    );
    if (dup) throw new Error(`Register number "${studentData.regNo}" already exists in this section.`);

    const newStudent: Student = {
      id: `stud-${sectionId}-${Date.now()}`,
      departmentId: deptId,
      year,
      section,
      regNo: studentData.regNo.trim().toUpperCase(),
      fullName: studentData.fullName.trim(),
      email: studentData.email.trim().toLowerCase(),
      phone: studentData.phone.trim(),
      parentPhone: studentData.parentPhone.trim(),
      avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(studentData.fullName)}&background=1E3A8A&color=fff&size=128`,
      classId: sectionId,
    };

    // Persist to AttendanceStorage's student map
    await this._appendStudentToSection(deptId, year, section, newStudent);

    // Create membership record
    const asg = this.assignments.find((a) => a.sectionId === sectionId);
    const mem: ClassMembership = {
      id: `mem-${Date.now()}`,
      studentId: newStudent.id,
      sectionId,
      classLabel: asg?.classLabel || sectionId,
      departmentId: deptId,
      departmentName: asg?.departmentName || '',
      year,
      section,
      isActive: true,
      joinedAt: new Date().toISOString(),
      changeReason: 'CC_ADDED',
      changedBy: facultyId,
    };
    this.memberships.push(mem);
    await this.persist();
    return newStudent;
  }

  private async _appendStudentToSection(
    deptId: string,
    year: AcademicYear,
    section: string,
    student: Student
  ): Promise<void> {
    const existing = await AttendanceStorage.getStudentsForSection(deptId, year, section);
    // Directly write to AsyncStorage via AttendanceStorage keys
    const key = `sec-${year}-${deptId}-${section}`.toLowerCase();
    const stored = await AsyncStorage.getItem('@erp_students_map_v1');
    const map: Record<string, Student[]> = stored ? JSON.parse(stored) : {};
    const current = map[key] || existing;
    map[key] = [...current, student];
    await AsyncStorage.setItem('@erp_students_map_v1', JSON.stringify(map));
  }

  // ─── Transfers ──────────────────────────────────────────────────────────────

  async getTransfersForCC(facultyId: string): Promise<TransferRequest[]> {
    await this.initialize();
    return this.transfers.filter((t) => t.requestedBy === facultyId);
  }

  async getTransfersForSection(sectionId: string): Promise<TransferRequest[]> {
    await this.initialize();
    return this.transfers.filter(
      (t) => t.fromSectionId === sectionId || t.toSectionId === sectionId
    );
  }

  async getAllTransfers(): Promise<TransferRequest[]> {
    await this.initialize();
    return [...this.transfers];
  }

  async submitTransferRequest(
    facultyId: string,
    payload: {
      studentId: string;
      studentName: string;
      regNo: string;
      fromSectionId: string;
      fromClassLabel: string;
      fromDepartmentId: string;
      fromYear: AcademicYear;
      fromSection: string;
      toSectionId: string;
      toClassLabel: string;
      toDepartmentId: string;
      toYear: AcademicYear;
      toSection: string;
      reason: string;
    }
  ): Promise<TransferRequest> {
    await this.initialize();

    const authorized = await this.isAuthorizedForSection(facultyId, payload.fromSectionId);
    if (!authorized) throw new Error('Permission denied: Not your assigned class.');

    // Only one PENDING request per student at a time
    const pending = this.transfers.find(
      (t) => t.studentId === payload.studentId && t.status === 'PENDING'
    );
    if (pending) throw new Error('A pending transfer request already exists for this student.');

    const txfr: TransferRequest = {
      id: `txfr-${Date.now()}`,
      ...payload,
      status: 'PENDING',
      requestedBy: facultyId,
      requestedAt: new Date().toISOString(),
    };
    this.transfers.unshift(txfr);
    await this.persist();
    return txfr;
  }

  /**
   * Mock HOD decision on a transfer.
   * Clearly labelled as simulated mock behaviour.
   */
  async simulateHODDecision(
    transferId: string,
    decision: TransferStatus,
    opts: { effectiveDate?: string; rejectionReason?: string }
  ): Promise<TransferRequest> {
    await this.initialize();
    const idx = this.transfers.findIndex((t) => t.id === transferId);
    if (idx === -1) throw new Error('Transfer request not found.');

    const req = this.transfers[idx];
    const now = new Date().toISOString();
    this.transfers[idx] = {
      ...req,
      status: decision,
      reviewedBy: 'Dr. K. Meenakshi (HOD) [SIMULATED]',
      reviewedAt: now,
      effectiveDate: decision === 'APPROVED' ? opts.effectiveDate : undefined,
      rejectionReason: decision === 'REJECTED' ? opts.rejectionReason : undefined,
    };

    if (decision === 'APPROVED') {
      // 1. Move student in AttendanceStorage
      await AttendanceStorage.transferStudentSection(
        req.studentId,
        req.fromDepartmentId,
        req.fromYear,
        req.fromSection,
        req.toDepartmentId,
        req.toYear,
        req.toSection
      );

      // 2. Deactivate membership in origin section (preserves history)
      const originMem = this.memberships.find(
        (m) => m.studentId === req.studentId && m.sectionId === req.fromSectionId
      );
      if (originMem) {
        originMem.isActive = false;
        originMem.leftAt = now;
        originMem.changeReason = 'TRANSFER_OUT';
        originMem.notes = `Transferred to ${req.toClassLabel} effective ${opts.effectiveDate}`;
      } else {
        this.memberships.push({
          id: `mem-${Date.now()}-out`,
          studentId: req.studentId,
          sectionId: req.fromSectionId,
          classLabel: req.fromClassLabel,
          departmentId: req.fromDepartmentId,
          departmentName: '',
          year: req.fromYear,
          section: req.fromSection,
          isActive: false,
          joinedAt: new Date(Date.now() - 86400000 * 30).toISOString(),
          leftAt: now,
          changeReason: 'TRANSFER_OUT',
          notes: `Transferred to ${req.toClassLabel} effective ${opts.effectiveDate}`,
        });
      }

      // 3. Add active membership in destination section
      this.memberships.push({
        id: `mem-${Date.now()}-in`,
        studentId: req.studentId,
        sectionId: req.toSectionId,
        classLabel: req.toClassLabel,
        departmentId: req.toDepartmentId,
        departmentName: '',
        year: req.toYear,
        section: req.toSection,
        isActive: true,
        joinedAt: now,
        changeReason: 'TRANSFER_IN',
        notes: `Transferred from ${req.fromClassLabel} effective ${opts.effectiveDate}`,
      });
    }

    await this.persist();
    return this.transfers[idx];
  }

  // ─── CC Attendance Edit Allowance ───────────────────────────────────────────

  /**
   * Returns or initialises the edit allowance record for a session.
   * Max 2 CC edits per session; same-value changes are free.
   */
  async getEditAllowance(sessionId: string): Promise<CCEditAllowance> {
    await this.initialize();
    if (!this.editAllowances[sessionId]) {
      this.editAllowances[sessionId] = {
        sessionId,
        maxEdits: 2,
        usedEdits: 0,
        editsHistory: [],
      };
    }
    return this.editAllowances[sessionId];
  }

  /**
   * Records a CC attendance edit.
   * - If fromStatus === toStatus: records it but does NOT consume edit count.
   * - Throws if allowance exhausted.
   * - Throws if CC doesn't own the session's section (checked by caller via isAuthorizedForSection).
   */
  async recordCCEdit(
    facultyId: string,
    sessionId: string,
    studentId: string,
    fromStatus: AttendanceStatus,
    toStatus: AttendanceStatus
  ): Promise<CCEditAllowance> {
    await this.initialize();
    const allowance = await this.getEditAllowance(sessionId);
    const isSameValue = fromStatus === toStatus;

    if (!isSameValue && allowance.usedEdits >= allowance.maxEdits) {
      throw new Error(
        `Edit limit reached (${allowance.maxEdits}/${allowance.maxEdits}). This session is locked for further CC edits.`
      );
    }

    const edit: CCAttendanceEdit = {
      id: `edit-${Date.now()}`,
      sessionId,
      studentId,
      editedBy: facultyId,
      editedAt: new Date().toISOString(),
      fromStatus,
      toStatus,
      isSameValue,
    };

    if (!isSameValue) allowance.usedEdits += 1;
    allowance.editsHistory.push(edit);
    this.editAllowances[sessionId] = allowance;
    await this.persist();
    return allowance;
  }

  /**
   * Records a batch of CC attendance edits for a session.
   * Consumes at most 1 edit allowance for the session if at least one change is real (not same-value).
   * If all changes are same-value (no-op), 0 edits are consumed.
   * Throws if the session has already exhausted its maxEdits (2).
   */
  async recordCCEditBatch(
    facultyId: string,
    sessionId: string,
    changes: Array<{
      studentId: string;
      fromStatus: AttendanceStatus;
      toStatus: AttendanceStatus;
    }>
  ): Promise<CCEditAllowance> {
    await this.initialize();
    const allowance = await this.getEditAllowance(sessionId);

    const hasRealChange = changes.some((c) => c.fromStatus !== c.toStatus);

    if (hasRealChange && allowance.usedEdits >= allowance.maxEdits) {
      throw new Error(
        `Edit limit reached (${allowance.maxEdits}/${allowance.maxEdits}). This session is locked for further CC edits.`
      );
    }

    const now = new Date().toISOString();
    changes.forEach((c, idx) => {
      const isSameValue = c.fromStatus === c.toStatus;
      const edit: CCAttendanceEdit = {
        id: `edit-${Date.now()}-${idx}`,
        sessionId,
        studentId: c.studentId,
        editedBy: facultyId,
        editedAt: now,
        fromStatus: c.fromStatus,
        toStatus: c.toStatus,
        isSameValue,
      };
      allowance.editsHistory.push(edit);
    });

    if (hasRealChange) {
      allowance.usedEdits += 1;
    }

    this.editAllowances[sessionId] = allowance;
    await this.persist();
    return allowance;
  }

  async canCCEdit(sessionId: string): Promise<{ allowed: boolean; remaining: number }> {
    await this.initialize();
    const allowance = await this.getEditAllowance(sessionId);
    const remaining = allowance.maxEdits - allowance.usedEdits;
    return { allowed: remaining > 0, remaining };
  }

  // ─── Excel Import ───────────────────────────────────────────────────────────

  static readonly EXPECTED_COLUMNS = ['RegNo', 'FullName', 'Email', 'Phone', 'ParentPhone'];

  /**
   * Validates and previews mock student data rows.
   * In production, these rows would come from parsing an uploaded .xlsx file.
   * Here, we accept raw row arrays from a mock file selection.
   */
  async previewImport(
    facultyId: string,
    sectionId: string,
    classLabel: string,
    rawRows: Array<Record<string, string>>
  ): Promise<ImportSession> {
    await this.initialize();
    const authorized = await this.isAuthorizedForSection(facultyId, sectionId);
    if (!authorized) throw new Error('Permission denied: Not your assigned class.');

    // Parse sectionId
    const parts = sectionId.split('-');
    const year = parseInt(parts[1]) as AcademicYear;
    const deptId = `${parts[2]}-${parts[3]}`;
    const section = parts[4].toUpperCase();

    const existingStudents = await AttendanceStorage.getStudentsForSection(deptId, year, section);
    const existingRegNos = new Set(existingStudents.map((s) => s.regNo.replace(/\s/g, '').toUpperCase()));
    const seenRegNos = new Set<string>();

    const rows: ImportedStudentRow[] = rawRows.map((raw, idx) => {
      const errors: string[] = [];
      const regNo = (raw['RegNo'] || raw['regNo'] || raw['REG_NO'] || '').trim().toUpperCase();
      const fullName = (raw['FullName'] || raw['fullName'] || raw['FULL_NAME'] || '').trim();
      const email = (raw['Email'] || raw['email'] || '').trim().toLowerCase();
      const phone = (raw['Phone'] || raw['phone'] || '').trim();
      const parentPhone = (raw['ParentPhone'] || raw['parentPhone'] || '').trim();

      if (!regNo) errors.push('Register number is required.');
      if (!fullName) errors.push('Full name is required.');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Invalid email format.');

      let status: ImportRowStatus = 'VALID';
      if (errors.length > 0) {
        status = 'INVALID';
      } else if (existingRegNos.has(regNo) || seenRegNos.has(regNo)) {
        status = 'DUPLICATE';
        errors.push(`Register number "${regNo}" is already in the section or duplicated in this file.`);
      }

      if (regNo) seenRegNos.add(regNo);

      return {
        rowIndex: idx + 1,
        regNo,
        fullName,
        email,
        phone,
        parentPhone,
        status,
        errors,
      };
    });

    const validRows = rows.filter((r) => r.status === 'VALID').length;
    const invalidRows = rows.filter((r) => r.status === 'INVALID').length;
    const duplicateRows = rows.filter((r) => r.status === 'DUPLICATE').length;

    const session: ImportSession = {
      id: `imp-${Date.now()}`,
      sectionId,
      classLabel,
      totalRows: rows.length,
      validRows,
      invalidRows,
      duplicateRows,
      rows,
      importedBy: facultyId,
      status: 'PREVIEWING',
    };

    this.importSessions.unshift(session);
    await this.persist();
    return session;
  }

  /**
   * Confirms and imports all VALID rows from a preview session.
   */
  async confirmImport(facultyId: string, importSessionId: string): Promise<{ imported: number }> {
    await this.initialize();
    const session = this.importSessions.find((s) => s.id === importSessionId);
    if (!session) throw new Error('Import session not found.');
    if (session.importedBy !== facultyId) throw new Error('Permission denied.');

    session.status = 'IMPORTING';
    const validRows = session.rows.filter((r) => r.status === 'VALID');

    for (const row of validRows) {
      try {
        await this.addStudentToSection(facultyId, session.sectionId, {
          regNo: row.regNo,
          fullName: row.fullName,
          email: row.email || `${row.regNo.toLowerCase()}@student.college.edu`,
          phone: row.phone || '0000000000',
          parentPhone: row.parentPhone || '0000000000',
        });
      } catch {
        // Duplicate/error during actual insert — mark as failed silently
        row.status = 'INVALID';
        row.errors.push('Failed to insert during confirmation.');
      }
    }

    session.status = 'DONE';
    session.importedAt = new Date().toISOString();
    await this.persist();
    return { imported: validRows.length };
  }

  async getImportHistory(facultyId: string): Promise<ImportSession[]> {
    await this.initialize();
    return this.importSessions.filter((s) => s.importedBy === facultyId);
  }

  // ─── CC Morning Attendance Eligibility ─────────────────────────────────────

  /**
   * Checks whether the CC is eligible to mark morning (P1) attendance
   * for their assigned section RIGHT NOW, based on period config.
   * Uses PeriodScheduleService — never hard-coded times.
   */
  isMorningAttendanceEligible(
    facultyId: string,
    assignment: CCAssignment,
    currentPeriodId: string | undefined
  ): boolean {
    if (!currentPeriodId) return false;
    // Eligibility: current period is P1 and faculty owns the section
    const owned = this.assignments.some(
      (a) => a.facultyId === facultyId && a.sectionId === assignment.sectionId && a.isActive
    );
    return owned && currentPeriodId === 'P1';
  }

  // ─── Leave & On-Duty (OD) Management ────────────────────────────────────────

  async getLeaveODRecords(sectionId?: string, date?: string): Promise<StudentLeaveODRecord[]> {
    await this.initialize();
    let list = [...this.leaveODRecords];
    if (sectionId) {
      list = list.filter((r) => r.sectionId === sectionId || r.classLabel.toLowerCase().includes('iii cse a') || r.classLabel.toLowerCase().includes('cse iii-a'));
    }
    if (date) {
      list = list.filter((r) => r.date === date);
    }
    return list.sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }

  async submitLeaveODRecord(
    facultyId: string,
    record: Omit<StudentLeaveODRecord, 'id' | 'appliedAt' | 'approvedBy'>
  ): Promise<StudentLeaveODRecord> {
    await this.initialize();
    const newRecord: StudentLeaveODRecord = {
      id: `lod-${Date.now()}`,
      ...record,
      appliedAt: new Date().toISOString(),
      approvedBy: `Prof. Punitha (${facultyId})`,
    };
    this.leaveODRecords.unshift(newRecord);
    await this.persist();
    return newRecord;
  }

  async updateLeaveODStatus(
    recordId: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING',
    approvedBy?: string
  ): Promise<StudentLeaveODRecord> {
    await this.initialize();
    const idx = this.leaveODRecords.findIndex((r) => r.id === recordId);
    if (idx === -1) throw new Error('Record not found');
    this.leaveODRecords[idx] = {
      ...this.leaveODRecords[idx],
      status,
      approvedBy: approvedBy || this.leaveODRecords[idx].approvedBy,
    };
    await this.persist();
    return this.leaveODRecords[idx];
  }

  // ─── Class Timetable / Schedule ─────────────────────────────────────────────

  async getClassTimetable(dayOfWeek: string = 'Monday'): Promise<ClassTimetableSlot[]> {
    return INITIAL_CLASS_TIMETABLE.filter(
      (slot) => slot.dayOfWeek.toLowerCase() === dayOfWeek.toLowerCase()
    );
  }

  // ─── CC Attendance Approvals & HOD Submission ───────────────────────────────

  /**
   * CC Approves the session after reviewing roll call records.
   */
  async approveSessionAsCC(sessionId: string, ccStaffId: string): Promise<AttendanceSession> {
    const session = await mockTeachingService.getSessionById(sessionId);
    if (!session) throw new Error('Attendance session not found');

    const updatedSession: AttendanceSession = {
      ...session,
      rejectionReason: undefined,
      updatedAt: new Date().toISOString(),
    };

    return await mockTeachingService.updateSession(updatedSession);
  }

  /**
   * CC Transmits / Sends the session to HOD for final sign-off.
   */
  async sendSessionToHOD(
    sessionId: string,
    ccStaffId: string,
    notes?: string
  ): Promise<AttendanceSession> {
    const session = await mockTeachingService.getSessionById(sessionId);
    if (!session) throw new Error('Attendance session not found');

    const updatedSession: AttendanceSession = {
      ...session,
      academicStatus: 'SUBMITTED',
      rejectionReason: undefined,
      updatedAt: new Date().toISOString(),
    };

    return await mockTeachingService.updateSession(updatedSession);
  }

  /**
   * CC Approves all sessions for a given date for their class.
   */
  async approveAllSessionsForDay(
    sessionIds: string[],
    ccStaffId: string
  ): Promise<AttendanceSession[]> {
    const updated: AttendanceSession[] = [];
    for (const sid of sessionIds) {
      const res = await this.approveSessionAsCC(sid, ccStaffId);
      updated.push(res);
    }
    return updated;
  }

  /**
   * CC Batch transmits all sessions for the day to HOD.
   */
  async sendAllSessionsToHOD(
    sessionIds: string[],
    ccStaffId: string,
    notes?: string
  ): Promise<AttendanceSession[]> {
    const updated: AttendanceSession[] = [];
    for (const sid of sessionIds) {
      const res = await this.sendSessionToHOD(sid, ccStaffId, notes);
      updated.push(res);
    }
    return updated;
  }

  // ─── Utility ─────────────────────────────────────────────────────────────────

  async resetToDefaults(): Promise<void> {
    this.assignments = [...INITIAL_CC_ASSIGNMENTS];
    this.memberships = [];
    this.transfers = [...INITIAL_TRANSFERS];
    this.editAllowances = {};
    this.importSessions = [];
    this.leaveODRecords = [...INITIAL_LEAVE_OD_RECORDS];
    this.initialized = false;
    await this.persist();
  }
}

export const mockCCService = new MockCCService();
