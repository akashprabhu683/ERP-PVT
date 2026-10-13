import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DepartmentClassItem,
  TimetableVersion,
  TimetableSlot,
  TimetableModificationRequest,
  SaturdayScheduleConfig,
  SubstitutionItem,
  HODAuditLogEntry,
  FacultyDutyStatus,
  DailyAttendanceMetric,
  StudentAttendanceSummary,
  HODClassStudentDetail,
  DayOfWeek,
} from '../../types/hod';
import {
  AcademicYear,
  AttendanceRecord,
  AttendanceSession,
  PeriodId,
  TeachingAssignment,
} from '../../types/attendance';
import { User } from '../../types/auth';
import { COLLEGE_PERIODS, PeriodScheduleService } from '../../utils/periodSchedule';
import { mockTeachingService } from './mockTeachingService';
import { mockAuthService } from './mockAuthService';
import { mockCCService } from './mockCCService';
import { AttendanceStorage } from '../attendanceStorage';

const STORAGE_KEYS = {
  CLASSES: '@campus_hod_classes_v1',
  TIMETABLES: '@campus_hod_timetables_v1',
  TIMETABLE_REQUESTS: '@campus_hod_timetable_requests_v1',
  SATURDAY: '@campus_hod_saturday_v1',
  SUBSTITUTIONS: '@campus_hod_substitutions_v1',
  AUDIT_LOG: '@campus_hod_audit_log_v1',
};

const todayDateStr = new Date().toISOString().split('T')[0];

// --- Initial Seed: Department Classes ---
export const INITIAL_HOD_CLASSES: DepartmentClassItem[] = [
  {
    id: 'class-cse-1-a',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 1,
    section: 'A',
    label: 'CSE I-A',
    room: 'Hall 101',
    capacity: 50,
    enrolledStudentsCount: 45,
    classCoordinatorId: 'FAC_KARTHI',
    classCoordinatorName: 'Prof. N. Karthi',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-1-b',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 1,
    section: 'B',
    label: 'CSE I-B',
    room: 'Hall 102',
    capacity: 50,
    enrolledStudentsCount: 44,
    classCoordinatorId: 'FAC_ANITHA',
    classCoordinatorName: 'Prof. R. Anitha',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-2-a',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    label: 'CSE II-A',
    room: 'Hall 201',
    capacity: 50,
    enrolledStudentsCount: 45,
    classCoordinatorId: 'FAC001',
    classCoordinatorName: 'Prof. S. Arun Kumar',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-2-b',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'B',
    label: 'CSE II-B',
    room: 'Hall 202',
    capacity: 50,
    enrolledStudentsCount: 43,
    classCoordinatorId: 'FAC_DIVYA',
    classCoordinatorName: 'Prof. V. Divya',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-3-a',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    label: 'CSE III-A',
    room: 'Hall 301',
    capacity: 50,
    enrolledStudentsCount: 45,
    classCoordinatorId: 'CC001',
    classCoordinatorName: 'Prof. T. Priya',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-3-b',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'B',
    label: 'CSE III-B',
    room: 'Hall 302',
    capacity: 50,
    enrolledStudentsCount: 42,
    classCoordinatorId: 'FAC_MANOJ',
    classCoordinatorName: 'Prof. G. Manoj',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-4-a',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 4,
    section: 'A',
    label: 'CSE IV-A',
    room: 'Lab CSE-1',
    capacity: 50,
    enrolledStudentsCount: 46,
    classCoordinatorId: 'FAC_SURESH',
    classCoordinatorName: 'Prof. D. Suresh',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
  {
    id: 'class-cse-4-b',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 4,
    section: 'B',
    label: 'CSE IV-B',
    room: 'Lab CSE-2',
    capacity: 50,
    enrolledStudentsCount: 45,
    classCoordinatorId: 'FAC_MALINI',
    classCoordinatorName: 'Prof. L. Malini',
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
  },
];

// --- Initial Seed: Master Timetable ---
export const INITIAL_TIMETABLE_VERSIONS: TimetableVersion[] = [
  {
    id: 'tt-v1.0-cse',
    departmentId: 'dept-cse',
    academicYear: 3,
    semester: 5,
    versionNumber: 'v1.0',
    status: 'ACTIVE',
    effectiveFrom: '2026-06-15',
    createdDate: '2026-06-01T10:00:00Z',
    approvedBy: 'Dr. K. Meenakshi (HOD)',
    approvedAt: '2026-06-05T14:00:00Z',
    notes: 'Odd Semester 2026-27 Approved Master Schedule',
    slots: [
      {
        id: 'slot-1',
        dayOfWeek: 'Monday',
        periodId: 'P1',
        subjectCode: 'CS8492',
        subjectName: 'Database Management Systems',
        facultyId: 'FAC001',
        facultyName: 'Prof. S. Arun Kumar',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-2',
        dayOfWeek: 'Monday',
        periodId: 'P2',
        subjectCode: 'CS8451',
        subjectName: 'Operating Systems',
        facultyId: 'CC001',
        facultyName: 'Prof. T. Priya',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-3',
        dayOfWeek: 'Monday',
        periodId: 'P3',
        subjectCode: 'CS8461',
        subjectName: 'Operating Systems Laboratory',
        facultyId: 'CC001',
        facultyName: 'Prof. T. Priya',
        room: 'Lab CSE-1',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
        isLab: true,
      },
      {
        id: 'slot-4',
        dayOfWeek: 'Monday',
        periodId: 'P4',
        subjectCode: 'CS8791',
        subjectName: 'Cloud Architecture & DevOps',
        facultyId: 'FAC001',
        facultyName: 'Prof. S. Arun Kumar',
        room: 'Hall 401',
        className: 'CSE IV-A',
        year: 4,
        section: 'A',
      },
      {
        id: 'slot-5',
        dayOfWeek: 'Monday',
        periodId: 'P5',
        subjectCode: 'CS8493',
        subjectName: 'Compiler Design',
        facultyId: 'FAC_DIVYA',
        facultyName: 'Prof. V. Divya',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-6',
        dayOfWeek: 'Tuesday',
        periodId: 'P1',
        subjectCode: 'CS8451',
        subjectName: 'Operating Systems',
        facultyId: 'CC001',
        facultyName: 'Prof. T. Priya',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-7',
        dayOfWeek: 'Tuesday',
        periodId: 'P2',
        subjectCode: 'CS8492',
        subjectName: 'Database Management Systems',
        facultyId: 'FAC001',
        facultyName: 'Prof. S. Arun Kumar',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-8',
        dayOfWeek: 'Wednesday',
        periodId: 'P1',
        subjectCode: 'CS8492',
        subjectName: 'Database Management Systems',
        facultyId: 'FAC001',
        facultyName: 'Prof. S. Arun Kumar',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-9',
        dayOfWeek: 'Thursday',
        periodId: 'P2',
        subjectCode: 'CS8451',
        subjectName: 'Operating Systems',
        facultyId: 'CC001',
        facultyName: 'Prof. T. Priya',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
      {
        id: 'slot-10',
        dayOfWeek: 'Friday',
        periodId: 'P3',
        subjectCode: 'CS8492',
        subjectName: 'Database Management Systems',
        facultyId: 'FAC001',
        facultyName: 'Prof. S. Arun Kumar',
        room: 'Hall 301',
        className: 'CSE III-A',
        year: 3,
        section: 'A',
      },
    ],
  },
  {
    id: 'tt-v1.1-cse-draft',
    departmentId: 'dept-cse',
    academicYear: 3,
    semester: 5,
    versionNumber: 'v1.1',
    status: 'DRAFT',
    effectiveFrom: '2026-10-01',
    createdDate: '2026-09-25T11:00:00Z',
    notes: 'Proposed slot adjustments for AI/ML elective lab sessions',
    slots: [],
  },
];

// --- Initial Seed: Timetable Modification Requests ---
export const INITIAL_TIMETABLE_REQUESTS: TimetableModificationRequest[] = [
  {
    id: 'tt-req-001',
    facultyId: 'FAC001',
    facultyName: 'Prof. S. Arun Kumar',
    departmentId: 'dept-cse',
    className: 'CSE III-A',
    subjectCode: 'CS8492',
    currentDay: 'Monday',
    currentPeriodId: 'P1',
    requestedDay: 'Monday',
    requestedPeriodId: 'P4',
    reason: 'Guest lecture arranged with industry specialist during morning session; requesting to swap slot.',
    status: 'PENDING',
    submittedAt: `${todayDateStr}T07:45:00Z`,
  },
];

// --- Initial Seed: Saturday Temporary Schedule ---
export const INITIAL_SATURDAY_CONFIG: SaturdayScheduleConfig = {
  id: 'sat-cfg-current',
  date: '2026-10-03', // Upcoming Saturday
  isWorkingDay: true,
  followsWeekday: 'Tuesday',
  decidedBy: 'HOD001',
  decidedAt: '2026-09-26T16:00:00Z',
};

// --- Initial Seed: Substitutions ---
export const INITIAL_SUBSTITUTIONS: SubstitutionItem[] = [
  {
    id: 'sub-001',
    sessionDate: todayDateStr,
    periodId: 'P2',
    timeSlot: '09:20 - 10:10',
    className: 'CSE III-A',
    year: 3,
    section: 'A',
    subjectCode: 'CS8493',
    subjectName: 'Compiler Design',
    room: 'Hall 301',
    regularFacultyId: 'FAC_DIVYA',
    regularFacultyName: 'Prof. V. Divya',
    coverageStatus: 'UNASSIGNED',
    notes: 'Faculty declared medical leave for morning sessions.',
  },
  {
    id: 'sub-002',
    sessionDate: todayDateStr,
    periodId: 'P4',
    timeSlot: '11:15 - 12:00',
    className: 'CSE II-B',
    year: 2,
    section: 'B',
    subjectCode: 'CS8391',
    subjectName: 'Data Structures',
    room: 'Hall 202',
    regularFacultyId: 'FAC_MANOJ',
    regularFacultyName: 'Prof. G. Manoj',
    substituteFacultyId: 'FAC001',
    substituteFacultyName: 'Prof. S. Arun Kumar',
    coverageStatus: 'ASSIGNED',
    assignedBy: 'Dr. K. Meenakshi (HOD)',
    assignedAt: `${todayDateStr}T08:10:00Z`,
    notes: 'On official accreditation duty at conference hall.',
  },
];

// --- Initial Seed: Audit Log ---
export const INITIAL_AUDIT_LOG: HODAuditLogEntry[] = [
  {
    id: 'audit-001',
    action: 'ACCEPT_ATTENDANCE',
    targetId: 'sess-today-p1-arun',
    targetDescription: 'Period 1 • CSE III-A (Database Management Systems)',
    performedBy: 'HOD001',
    performedByName: 'Dr. K. Meenakshi',
    timestamp: `${todayDateStr}T09:25:00Z`,
    details: { present: 40, absent: 3, od: 2 },
  },
  {
    id: 'audit-002',
    action: 'REJECT_ATTENDANCE',
    targetId: 'sess-today-p2-rejected',
    targetDescription: 'Period 2 • ECE II-A (Computer Architecture & Networks)',
    performedBy: 'HOD001',
    performedByName: 'Dr. K. Meenakshi',
    timestamp: `${todayDateStr}T10:15:00Z`,
    reason: 'Discrepancy in Roll 014 (Kavitha S): On Duty sports certificate missing in portal.',
  },
  {
    id: 'audit-003',
    action: 'ASSIGN_SUBSTITUTE',
    targetId: 'sub-002',
    targetDescription: 'Period 4 • CSE II-B (Data Structures)',
    performedBy: 'HOD001',
    performedByName: 'Dr. K. Meenakshi',
    timestamp: `${todayDateStr}T08:10:00Z`,
    details: { substitute: 'Prof. S. Arun Kumar', regular: 'Prof. G. Manoj' },
  },
];

type HODStateListener = () => void;
const listeners: Set<HODStateListener> = new Set();

class MockHODService {
  private classes: DepartmentClassItem[] = [];
  private timetableVersions: TimetableVersion[] = [];
  private timetableRequests: TimetableModificationRequest[] = [];
  private saturdayConfig: SaturdayScheduleConfig = INITIAL_SATURDAY_CONFIG;
  private substitutions: SubstitutionItem[] = [];
  private auditLog: HODAuditLogEntry[] = [];
  private initialized = false;

  private notify() {
    listeners.forEach((fn) => fn());
  }

  subscribe(listener: HODStateListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      const [clsRaw, ttRaw, reqRaw, satRaw, subRaw, audRaw] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CLASSES),
        AsyncStorage.getItem(STORAGE_KEYS.TIMETABLES),
        AsyncStorage.getItem(STORAGE_KEYS.TIMETABLE_REQUESTS),
        AsyncStorage.getItem(STORAGE_KEYS.SATURDAY),
        AsyncStorage.getItem(STORAGE_KEYS.SUBSTITUTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.AUDIT_LOG),
      ]);

      this.classes = clsRaw ? JSON.parse(clsRaw) : [...INITIAL_HOD_CLASSES];
      this.timetableVersions = ttRaw ? JSON.parse(ttRaw) : [...INITIAL_TIMETABLE_VERSIONS];
      this.timetableRequests = reqRaw ? JSON.parse(reqRaw) : [...INITIAL_TIMETABLE_REQUESTS];
      this.saturdayConfig = satRaw ? JSON.parse(satRaw) : INITIAL_SATURDAY_CONFIG;
      this.substitutions = subRaw ? JSON.parse(subRaw) : [...INITIAL_SUBSTITUTIONS];
      this.auditLog = audRaw ? JSON.parse(audRaw) : [...INITIAL_AUDIT_LOG];
    } catch {
      this.classes = [...INITIAL_HOD_CLASSES];
      this.timetableVersions = [...INITIAL_TIMETABLE_VERSIONS];
      this.timetableRequests = [...INITIAL_TIMETABLE_REQUESTS];
      this.saturdayConfig = INITIAL_SATURDAY_CONFIG;
      this.substitutions = [...INITIAL_SUBSTITUTIONS];
      this.auditLog = [...INITIAL_AUDIT_LOG];
    }

    this.initialized = true;
  }

  private async persistClasses(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));
    this.notify();
  }

  private async persistTimetables(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.TIMETABLES, JSON.stringify(this.timetableVersions));
    this.notify();
  }

  private async persistTimetableRequests(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.TIMETABLE_REQUESTS, JSON.stringify(this.timetableRequests));
    this.notify();
  }

  private async persistSaturday(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SATURDAY, JSON.stringify(this.saturdayConfig));
    this.notify();
  }

  private async persistSubstitutions(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SUBSTITUTIONS, JSON.stringify(this.substitutions));
    this.notify();
  }

  private async persistAudit(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.AUDIT_LOG, JSON.stringify(this.auditLog));
    this.notify();
  }

  async logAudit(entry: Omit<HODAuditLogEntry, 'id' | 'timestamp'>): Promise<void> {
    await this.initialize();
    const newEntry: HODAuditLogEntry = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.auditLog.unshift(newEntry);
    await this.persistAudit();
  }

  async getAuditLog(): Promise<HODAuditLogEntry[]> {
    await this.initialize();
    return [...this.auditLog];
  }

  // ---------------------------------------------------------------------------
  // 1. DASHBOARD & OVERVIEW METRICS
  // ---------------------------------------------------------------------------
  async getDashboardMetrics(departmentId: string): Promise<{
    expectedSessions: number;
    submittedSessions: number;
    acceptedSessions: number;
    pendingReviewCount: number;
    resubmittedCount: number;
    completionPercentage: number;
    facultyOnDutyCount: number;
    unavailabilityCount: number;
    unassignedCoverageCount: number;
    pendingMembershipRequestsCount: number;
    pendingTransferRequestsCount: number;
    pendingTimetableRequestsCount: number;
  }> {
    await this.initialize();
    await mockTeachingService.initialize();

    const allSessions = await this.getDepartmentSessions(departmentId);
    const todaySessions = allSessions.filter((s) => s.sessionDate === todayDateStr);

    const expectedSessions = 12; // Standard department expected teaching sessions per day
    const submittedSessions = todaySessions.filter(
      (s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED' || s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL'
    ).length;
    const acceptedSessions = todaySessions.filter((s) => s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL').length;
    const pendingReviewCount = todaySessions.filter((s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED').length;
    const resubmittedCount = todaySessions.filter((s) => s.academicStatus === 'RESUBMITTED').length;
    const completionPercentage = expectedSessions > 0 ? Math.round((submittedSessions / expectedSessions) * 100) : 0;

    // Unavailabilities & substitutions
    const unavailabilities = this.substitutions.filter((s) => s.sessionDate === todayDateStr);
    const unassignedCoverageCount = unavailabilities.filter((s) => s.coverageStatus === 'UNASSIGNED').length;

    // Faculty members in department
    const allUsers = await mockAuthService.getAllUsers();
    const deptFaculty = allUsers.filter((u) => u.departmentId === departmentId && u.role === 'FACULTY' && u.membershipStatus === 'APPROVED');
    const facultyOnDutyCount = Math.max(0, deptFaculty.length - unavailabilities.length);

    // Pending memberships
    const pendingUsers = await mockAuthService.getPendingUsers(departmentId);

    // Pending transfers
    const pendingTransfers = await this.getPendingTransfers(departmentId);

    // Pending timetable requests
    const pendingTimetableRequests = this.timetableRequests.filter((r) => r.status === 'PENDING' && r.departmentId === departmentId);

    return {
      expectedSessions,
      submittedSessions,
      acceptedSessions,
      pendingReviewCount,
      resubmittedCount,
      completionPercentage,
      facultyOnDutyCount,
      unavailabilityCount: unavailabilities.length,
      unassignedCoverageCount,
      pendingMembershipRequestsCount: pendingUsers.length,
      pendingTransferRequestsCount: pendingTransfers.length,
      pendingTimetableRequestsCount: pendingTimetableRequests.length,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. ATTENDANCE REVIEW & SESSIONS
  // ---------------------------------------------------------------------------
  /**
   * Retrieves all sessions for a department.
   * NOTE: Per requirement 12, HOD must be able to review attendance for classes
   * within their department even when the assigned faculty's home department differs!
   */
  async getDepartmentSessions(departmentId: string): Promise<AttendanceSession[]> {
    const sessions = await mockTeachingService.getAllSessions();
    return sessions.filter((s) => s.departmentId === departmentId);
  }

  async acceptSession(sessionId: string, hodStaffId: string, hodName: string): Promise<AttendanceSession> {
    await this.initialize();
    const sessions = await mockTeachingService.getAllSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) throw new Error('Session not found.');

    const now = new Date().toISOString();
    const updated: AttendanceSession = {
      ...target,
      academicStatus: 'ACCEPTED',
      hodReviewedAt: now,
      hodReviewedBy: `${hodName} (HOD)`,
      updatedAt: now,
    };

    await mockTeachingService.updateSession(updated);

    await this.logAudit({
      action: 'ACCEPT_ATTENDANCE',
      targetId: sessionId,
      targetDescription: `${updated.className || updated.departmentName} • ${updated.subjectName || updated.subjectCode} (${updated.periodId})`,
      performedBy: hodStaffId,
      performedByName: hodName,
      details: {
        present: updated.presentCount,
        absent: updated.absentCount,
        od: updated.odCount,
      },
    });

    return updated;
  }

  async rejectSession(
    sessionId: string,
    reason: string,
    hodStaffId: string,
    hodName: string
  ): Promise<AttendanceSession> {
    await this.initialize();

    if (!reason || !reason.trim()) {
      throw new Error('A mandatory rejection reason must be provided to the faculty.');
    }

    const sessions = await mockTeachingService.getAllSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) throw new Error('Session not found.');

    const now = new Date().toISOString();
    const updated: AttendanceSession = {
      ...target,
      academicStatus: 'REJECTED',
      rejectionReason: reason.trim(),
      hodReviewedAt: now,
      hodReviewedBy: `${hodName} (HOD)`,
      updatedAt: now,
    };

    await mockTeachingService.updateSession(updated);

    await this.logAudit({
      action: 'REJECT_ATTENDANCE',
      targetId: sessionId,
      targetDescription: `${updated.className || updated.departmentName} • ${updated.subjectName || updated.subjectCode} (${updated.periodId})`,
      performedBy: hodStaffId,
      performedByName: hodName,
      reason: reason.trim(),
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // 3. HOD ATTENDANCE EDITING & PERMITTED WINDOW CALCULATION
  // ---------------------------------------------------------------------------
  /**
   * Rule:
   * - Grace period is 15 minutes after the applicable period starts.
   * - HOD access continues until the end of the FOLLOWING period.
   * - After permitted boundary, attendance becomes FINAL and immutable.
   * - Uses centralized schedule COLLEGE_PERIODS.
   */
  canHODEditSession(session: AttendanceSession): {
    canEdit: boolean;
    reason?: string;
    windowLabel: string;
    expiresAt?: string;
  } {
    if (session.academicStatus === 'FINAL') {
      return {
        canEdit: false,
        reason: 'Session has been marked FINAL and is permanently immutable.',
        windowLabel: 'FINAL (Locked)',
      };
    }

    // Past date sessions are immutable
    if (session.sessionDate !== todayDateStr) {
      return {
        canEdit: false,
        reason: 'Past day attendance submissions are permanently locked.',
        windowLabel: 'Locked (Past Date)',
      };
    }

    if (!session.periodId) {
      return {
        canEdit: true,
        windowLabel: 'Live Editable',
      };
    }

    const currentSlotResolution = PeriodScheduleService.resolveCurrentSlot();
    const periodIndex = COLLEGE_PERIODS.findIndex((p) => p.id === session.periodId);
    if (periodIndex === -1) {
      return { canEdit: true, windowLabel: 'Live Editable' };
    }

    // Find following teaching period
    let followingPeriodEnd = '15:30';
    for (let i = periodIndex + 1; i < COLLEGE_PERIODS.length; i++) {
      if (COLLEGE_PERIODS[i].type === 'PERIOD') {
        followingPeriodEnd = COLLEGE_PERIODS[i].endTime;
        break;
      }
    }

    // Check if current time has passed the end of the following period
    // If mock override is active (e.g. P1, P2, etc.)
    if (currentSlotResolution.isOverridden && currentSlotResolution.overrideValue !== 'LIVE') {
      if (currentSlotResolution.overrideValue === 'AFTER') {
        return {
          canEdit: false,
          reason: 'College hours have concluded. Attendance is now locked as FINAL.',
          windowLabel: 'Locked (FINAL)',
        };
      }
      const overrideIndex = COLLEGE_PERIODS.findIndex((p) => p.id === currentSlotResolution.overrideValue);
      // If current override slot is further ahead than following period index
      if (overrideIndex > periodIndex + 2) {
        return {
          canEdit: false,
          reason: `Permitted HOD editing window expired at the end of the following period (${followingPeriodEnd}).`,
          windowLabel: 'Locked (FINAL)',
        };
      }
      return {
        canEdit: true,
        windowLabel: `Permitted Window (Until ${followingPeriodEnd})`,
        expiresAt: followingPeriodEnd,
      };
    }

    // Live clock check
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [endHours, endMins] = followingPeriodEnd.split(':').map(Number);
    const boundaryMinutes = endHours * 60 + endMins;

    if (currentMinutes > boundaryMinutes) {
      return {
        canEdit: false,
        reason: `Permitted HOD editing window expired at the end of the following period (${followingPeriodEnd}).`,
        windowLabel: 'Locked (FINAL)',
      };
    }

    return {
      canEdit: true,
      windowLabel: `Open (Valid until ${followingPeriodEnd})`,
      expiresAt: followingPeriodEnd,
    };
  }

  async editSessionAttendance(
    sessionId: string,
    records: AttendanceRecord[],
    editReason: string,
    hodStaffId: string,
    hodName: string
  ): Promise<AttendanceSession> {
    await this.initialize();

    const sessions = await mockTeachingService.getAllSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) throw new Error('Session not found.');

    const check = this.canHODEditSession(target);
    if (!check.canEdit) {
      throw new Error(check.reason || 'Attendance edit window has expired.');
    }

    // Recalculate tallies
    let presentCount = 0;
    let absentCount = 0;
    let odCount = 0;
    for (const r of records) {
      if (r.status === 'P') presentCount++;
      else if (r.status === 'A') absentCount++;
      else if (r.status === 'OD') odCount++;
    }

    const now = new Date().toISOString();
    const previousP = target.presentCount;
    const previousA = target.absentCount;

    const updated: AttendanceSession = {
      ...target,
      records,
      presentCount,
      absentCount,
      odCount,
      updatedAt: now,
      hodReviewedBy: `${hodName} (HOD Edited)`,
      hodReviewedAt: now,
    };

    await mockTeachingService.updateSession(updated);

    await this.logAudit({
      action: 'EDIT_ATTENDANCE',
      targetId: sessionId,
      targetDescription: `${updated.className || updated.departmentName} • ${updated.subjectName} (${updated.periodId})`,
      performedBy: hodStaffId,
      performedByName: hodName,
      reason: editReason || 'HOD attendance record adjustment within permitted window',
      details: {
        previous: { present: previousP, absent: previousA },
        new: { present: presentCount, absent: absentCount, od: odCount },
      },
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // 4. FACULTY MEMBERSHIP APPROVAL
  // ---------------------------------------------------------------------------
  async getPendingMemberships(departmentId: string): Promise<User[]> {
    await mockAuthService.initialize();
    return mockAuthService.getPendingUsers(departmentId);
  }

  async approveMembership(userId: string, hodStaffId: string, hodName: string): Promise<User> {
    await this.initialize();
    const user = await mockAuthService.approveUser(userId);

    await this.logAudit({
      action: 'APPROVE_MEMBERSHIP',
      targetId: userId,
      targetDescription: `Faculty: ${user.fullName} (${user.staffId}) • ${user.designation}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return user;
  }

  async rejectMembership(
    userId: string,
    reason: string,
    hodStaffId: string,
    hodName: string
  ): Promise<User> {
    await this.initialize();
    const user = await mockAuthService.rejectUser(userId, reason);

    await this.logAudit({
      action: 'REJECT_MEMBERSHIP',
      targetId: userId,
      targetDescription: `Faculty: ${user.fullName} (${user.staffId}) • ${user.designation}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      reason,
    });

    return user;
  }

  /**
   * Permission granted to Department HODs: directly register & onboard faculty into their department.
   * Creates the user with APPROVED status and logs the institutional audit record.
   */
  async registerDepartmentFaculty(
    payload: {
      staffId: string;
      fullName: string;
      email: string;
      phone: string;
      designation: string;
      qualification: string;
      password?: string;
      age?: number;
    },
    hodStaffId: string,
    hodName: string,
    departmentId: string,
    departmentName?: string
  ): Promise<User> {
    await this.initialize();

    if (!payload.staffId || !payload.staffId.trim()) {
      throw new Error('Staff ID is required.');
    }
    if (!payload.fullName || !payload.fullName.trim()) {
      throw new Error('Faculty full name is required.');
    }
    if (!payload.email) {
      throw new Error('Email address is required.');
    }

    const deptName = departmentName || 'Computer Science & Engineering';

    const newUser = await mockAuthService.registerFacultyByHOD({
      ...payload,
      departmentId,
      departmentName: deptName,
    });

    await this.logAudit({
      action: 'REGISTER_FACULTY',
      targetId: newUser.id,
      targetDescription: `HOD registered faculty: ${newUser.fullName} (${newUser.staffId}) • ${newUser.designation}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      details: {
        departmentId,
        designation: newUser.designation,
        email: newUser.email,
      },
    });

    this.notify();
    return newUser;
  }

  // ---------------------------------------------------------------------------
  // 5. CLASS MANAGEMENT
  // ---------------------------------------------------------------------------
  async getDepartmentClasses(departmentId: string): Promise<DepartmentClassItem[]> {
    await this.initialize();
    return this.classes.filter((c) => c.departmentId === departmentId);
  }

  async createClass(
    payload: {
      departmentId: string;
      departmentName: string;
      year: AcademicYear;
      section: string;
      room: string;
      capacity: number;
    },
    hodStaffId: string,
    hodName: string
  ): Promise<DepartmentClassItem> {
    await this.initialize();

    const cleanSec = payload.section.trim().toUpperCase();
    const roman = payload.year === 1 ? 'I' : payload.year === 2 ? 'II' : payload.year === 3 ? 'III' : 'IV';
    const deptAbbr = payload.departmentId.replace('dept-', '').toUpperCase();
    const label = `${deptAbbr} ${roman}-${cleanSec}`;

    // Check uniqueness
    const exists = this.classes.find(
      (c) => c.departmentId === payload.departmentId && c.year === payload.year && c.section === cleanSec
    );
    if (exists) {
      throw new Error(`Class ${label} already exists in the department.`);
    }

    const newClass: DepartmentClassItem = {
      id: `class-${payload.departmentId}-${payload.year}-${cleanSec.toLowerCase()}`,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      year: payload.year,
      section: cleanSec,
      label,
      room: payload.room.trim() || 'TBD',
      capacity: payload.capacity || 50,
      enrolledStudentsCount: 45, // default batch allocation
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    this.classes.push(newClass);
    await this.persistClasses();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: newClass.id,
      targetDescription: `Created Class: ${label} (Room: ${newClass.room})`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return newClass;
  }

  async updateClass(
    classId: string,
    updates: Partial<Pick<DepartmentClassItem, 'room' | 'capacity' | 'isActive'>>,
    hodStaffId: string,
    hodName: string
  ): Promise<DepartmentClassItem> {
    await this.initialize();
    const idx = this.classes.findIndex((c) => c.id === classId);
    if (idx === -1) throw new Error('Class not found.');

    this.classes[idx] = {
      ...this.classes[idx],
      ...updates,
    };
    await this.persistClasses();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: classId,
      targetDescription: `Updated Class Details: ${this.classes[idx].label}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      details: updates,
    });

    return this.classes[idx];
  }

  // ---------------------------------------------------------------------------
  // 6. CC ASSIGNMENT
  // ---------------------------------------------------------------------------
  async getEligibleFaculty(departmentId: string): Promise<User[]> {
    await mockAuthService.initialize();
    const all = await mockAuthService.getAllUsers();
    const filtered = all.filter(
      (u) => u.departmentId === departmentId && u.role === 'FACULTY' && u.membershipStatus === 'APPROVED'
    );
    const seen = new Set<string>();
    return filtered.filter((u) => {
      const key = (u.id || u.staffId || '').trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Returns ALL staff (FACULTY + HOD) belonging to the given department,
   * regardless of membership status – so HOD can see pending, approved, and rejected.
   */
  async getDepartmentStaff(departmentId: string): Promise<User[]> {
    await mockAuthService.initialize();
    const all = await mockAuthService.getAllUsers();
    const clean = departmentId.toLowerCase();
    const filtered = all.filter((u) => {
      const uDept = (u.departmentId || '').toLowerCase();
      return uDept === clean && (u.role === 'FACULTY' || u.role === 'HOD');
    });
    const seen = new Set<string>();
    return filtered.filter((u) => {
      const key = (u.id || u.staffId || '').trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async assignClassCoordinator(
    classId: string,
    facultyId: string,
    hodStaffId: string,
    hodName: string
  ): Promise<DepartmentClassItem> {
    await this.initialize();
    await mockAuthService.initialize();
    await mockCCService.initialize();

    const classIdx = this.classes.findIndex((c) => c.id === classId);
    if (classIdx === -1) throw new Error('Class not found.');

    const targetClass = this.classes[classIdx];
    const allUsers = await mockAuthService.getAllUsers();
    const faculty = allUsers.find((u) => u.id === facultyId || u.staffId === facultyId);
    if (!faculty) throw new Error('Faculty member not found.');

    // Check if faculty is already CC for another class
    const existingCCClass = this.classes.find(
      (c) => c.classCoordinatorId === faculty.staffId && c.id !== classId
    );
    if (existingCCClass) {
      throw new Error(`${faculty.fullName} is already assigned as Class Coordinator for ${existingCCClass.label}.`);
    }

    // Update Class Item
    this.classes[classIdx] = {
      ...targetClass,
      classCoordinatorId: faculty.staffId,
      classCoordinatorName: faculty.fullName,
    };
    await this.persistClasses();

    // Update Faculty User record via typed public API
    await mockAuthService.updateUser(faculty.staffId, {
      isCC: true,
      ccClassId: targetClass.label,
    });

    // Synchronize into mockCCService assignments via typed public API
    const asgId = `cc-asg-${Date.now()}`;
    const sectionId = `sec-${targetClass.year}-${targetClass.departmentId}-${targetClass.section.toLowerCase()}`;
    await mockCCService.upsertCCAssignment({
      id: asgId,
      facultyId: faculty.staffId,
      facultyName: faculty.fullName,
      departmentId: targetClass.departmentId,
      departmentName: targetClass.departmentName,
      year: targetClass.year,
      section: targetClass.section,
      classLabel: targetClass.label,
      sectionId,
      isActive: true,
      assignedAt: new Date().toISOString(),
    });

    await this.logAudit({
      action: 'ASSIGN_CC',
      targetId: classId,
      targetDescription: `Appointed ${faculty.fullName} as CC for ${targetClass.label}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return this.classes[classIdx];
  }

  // ---------------------------------------------------------------------------
  // 7. STUDENT SECTION-TRANSFER APPROVAL
  // ---------------------------------------------------------------------------
  async getPendingTransfers(departmentId: string) {
    const transfers = await mockCCService.getAllTransfers();
    return transfers.filter(
      (t) => t.fromDepartmentId === departmentId && t.status === 'PENDING'
    );
  }

  async getAllTransfers(departmentId: string) {
    const transfers = await mockCCService.getAllTransfers();
    return transfers.filter((t) => t.fromDepartmentId === departmentId);
  }

  async approveTransfer(
    transferId: string,
    effectiveDate: string,
    hodStaffId: string,
    hodName: string
  ) {
    await this.initialize();
    await mockCCService.initialize();

    if (!effectiveDate || !effectiveDate.trim()) {
      throw new Error('HOD must select an effective date for the student section transfer.');
    }

    const updated = await mockCCService.simulateHODDecision(transferId, 'APPROVED', {
      effectiveDate,
    });

    await this.logAudit({
      action: 'APPROVE_TRANSFER',
      targetId: transferId,
      targetDescription: `Transfer for ${updated.studentName} (${updated.regNo}): ${updated.fromClassLabel} ➔ ${updated.toClassLabel} effective ${effectiveDate}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      details: { effectiveDate },
    });

    return updated;
  }

  async rejectTransfer(
    transferId: string,
    reason: string,
    hodStaffId: string,
    hodName: string
  ) {
    await this.initialize();
    await mockCCService.initialize();

    if (!reason || !reason.trim()) {
      throw new Error('A mandatory reason is required to reject a student section transfer.');
    }

    const updated = await mockCCService.simulateHODDecision(transferId, 'REJECTED', {
      rejectionReason: reason.trim(),
    });

    await this.logAudit({
      action: 'REJECT_TRANSFER',
      targetId: transferId,
      targetDescription: `Rejected Transfer for ${updated.studentName} (${updated.regNo}): ${updated.fromClassLabel} ➔ ${updated.toClassLabel}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      reason: reason.trim(),
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // 8. TIMETABLE MANAGEMENT & SATURDAY SCHEDULING
  // ---------------------------------------------------------------------------
  async getTimetableVersions(departmentId: string): Promise<TimetableVersion[]> {
    await this.initialize();
    return this.timetableVersions.filter((v) => v.departmentId === departmentId);
  }

  async getActiveTimetable(departmentId: string, year?: AcademicYear): Promise<TimetableVersion | null> {
    await this.initialize();
    const active = this.timetableVersions.find(
      (v) => v.departmentId === departmentId && v.status === 'ACTIVE' && (!year || v.academicYear === year)
    );
    return active || this.timetableVersions[0] || null;
  }

  async uploadTimetable(
    payload: {
      departmentId: string;
      versionNumber: string;
      academicYear?: AcademicYear;
      semester?: number;
      notes?: string;
      effectiveFrom: string;
      slots: TimetableSlot[];
      makeActive?: boolean;
    },
    hodStaffId: string,
    hodName: string
  ): Promise<TimetableVersion> {
    await this.initialize();

    if (!payload.slots || payload.slots.length === 0) {
      throw new Error('Cannot upload timetable without any schedule slots.');
    }

    const versionNum = payload.versionNumber?.trim() || `v${this.timetableVersions.length + 1}.0`;
    const makeActive = payload.makeActive !== false;

    if (makeActive) {
      this.timetableVersions = this.timetableVersions.map((v) => {
        if (v.departmentId === payload.departmentId && v.status === 'ACTIVE') {
          return { ...v, status: 'ARCHIVED' as const };
        }
        return v;
      });
    }

    const newVersion: TimetableVersion = {
      id: `tt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      departmentId: payload.departmentId,
      academicYear: payload.academicYear || 3,
      semester: payload.semester || 5,
      versionNumber: versionNum,
      status: makeActive ? 'ACTIVE' : 'DRAFT',
      effectiveFrom: payload.effectiveFrom || todayDateStr,
      slots: payload.slots,
      createdDate: new Date().toISOString(),
      approvedBy: `${hodName} (HOD)`,
      approvedAt: new Date().toISOString(),
      notes: payload.notes?.trim() || 'Weekly Department Timetable',
    };

    this.timetableVersions.unshift(newVersion);
    await this.persistTimetables();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: newVersion.id,
      targetDescription: `Uploaded weekly timetable ${newVersion.versionNumber} (${newVersion.slots.length} slots, ${newVersion.status})`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return newVersion;
  }

  async setActiveTimetableVersion(
    versionId: string,
    hodStaffId: string,
    hodName: string
  ): Promise<TimetableVersion> {
    await this.initialize();
    const targetIdx = this.timetableVersions.findIndex((v) => v.id === versionId);
    if (targetIdx === -1) throw new Error('Timetable version not found.');

    const targetDept = this.timetableVersions[targetIdx].departmentId;

    this.timetableVersions = this.timetableVersions.map((v, idx) => {
      if (idx === targetIdx) {
        return {
          ...v,
          status: 'ACTIVE' as const,
          approvedBy: `${hodName} (HOD)`,
          approvedAt: new Date().toISOString(),
        };
      }
      if (v.departmentId === targetDept && v.status === 'ACTIVE') {
        return { ...v, status: 'ARCHIVED' as const };
      }
      return v;
    });

    await this.persistTimetables();

    const updated = this.timetableVersions[targetIdx];
    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: updated.id,
      targetDescription: `Activated weekly timetable version ${updated.versionNumber}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return updated;
  }

  async addTimetableSlot(
    versionId: string,
    slotData: Omit<TimetableSlot, 'id'>,
    hodStaffId: string,
    hodName: string
  ): Promise<TimetableSlot> {
    await this.initialize();
    const vIdx = this.timetableVersions.findIndex((v) => v.id === versionId);
    if (vIdx === -1) throw new Error('Timetable version not found.');

    const newSlot: TimetableSlot = {
      ...slotData,
      id: `slot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };

    this.timetableVersions[vIdx] = {
      ...this.timetableVersions[vIdx],
      slots: [...this.timetableVersions[vIdx].slots, newSlot],
    };

    await this.persistTimetables();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: newSlot.id,
      targetDescription: `Added slot ${newSlot.periodId} (${newSlot.subjectCode} - ${newSlot.className}) on ${newSlot.dayOfWeek}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return newSlot;
  }

  async updateTimetableSlot(
    versionId: string,
    updatedSlot: TimetableSlot,
    hodStaffId: string,
    hodName: string
  ): Promise<TimetableSlot> {
    await this.initialize();
    const vIdx = this.timetableVersions.findIndex((v) => v.id === versionId);
    if (vIdx === -1) throw new Error('Timetable version not found.');

    const slots = [...this.timetableVersions[vIdx].slots];
    const sIdx = slots.findIndex((s) => s.id === updatedSlot.id);
    if (sIdx === -1) throw new Error('Timetable slot not found.');

    slots[sIdx] = updatedSlot;

    this.timetableVersions[vIdx] = {
      ...this.timetableVersions[vIdx],
      slots,
    };

    await this.persistTimetables();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: updatedSlot.id,
      targetDescription: `Updated slot ${updatedSlot.periodId} (${updatedSlot.subjectCode} - ${updatedSlot.className}) on ${updatedSlot.dayOfWeek}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return updatedSlot;
  }

  async deleteTimetableSlot(
    versionId: string,
    slotId: string,
    hodStaffId: string,
    hodName: string
  ): Promise<void> {
    await this.initialize();
    const vIdx = this.timetableVersions.findIndex((v) => v.id === versionId);
    if (vIdx === -1) throw new Error('Timetable version not found.');

    const slotToDelete = this.timetableVersions[vIdx].slots.find((s) => s.id === slotId);
    this.timetableVersions[vIdx] = {
      ...this.timetableVersions[vIdx],
      slots: this.timetableVersions[vIdx].slots.filter((s) => s.id !== slotId),
    };

    await this.persistTimetables();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: slotId,
      targetDescription: slotToDelete
        ? `Deleted slot ${slotToDelete.periodId} (${slotToDelete.subjectCode}) on ${slotToDelete.dayOfWeek}`
        : `Deleted slot ${slotId}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });
  }

  async deleteTimetableVersion(
    versionId: string,
    hodStaffId: string,
    hodName: string
  ): Promise<void> {
    await this.initialize();
    const v = this.timetableVersions.find((item) => item.id === versionId);
    if (!v) throw new Error('Version not found.');
    if (v.status === 'ACTIVE') {
      throw new Error('Cannot delete currently ACTIVE timetable version. Please activate another version first.');
    }

    this.timetableVersions = this.timetableVersions.filter((item) => item.id !== versionId);
    await this.persistTimetables();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: versionId,
      targetDescription: `Deleted timetable version ${v.versionNumber}`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });
  }

  async getTimetableRequests(departmentId: string): Promise<TimetableModificationRequest[]> {
    await this.initialize();
    return this.timetableRequests.filter((r) => r.departmentId === departmentId);
  }

  async approveTimetableRequest(requestId: string, hodStaffId: string, hodName: string): Promise<TimetableModificationRequest> {
    await this.initialize();
    const idx = this.timetableRequests.findIndex((r) => r.id === requestId);
    if (idx === -1) throw new Error('Request not found.');

    const now = new Date().toISOString();
    this.timetableRequests[idx] = {
      ...this.timetableRequests[idx],
      status: 'APPROVED',
      reviewedBy: `${hodName} (HOD)`,
      reviewedAt: now,
    };
    await this.persistTimetableRequests();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: requestId,
      targetDescription: `Approved timetable swap for ${this.timetableRequests[idx].facultyName} (${this.timetableRequests[idx].className} ${this.timetableRequests[idx].subjectCode})`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return this.timetableRequests[idx];
  }

  async rejectTimetableRequest(
    requestId: string,
    reason: string,
    hodStaffId: string,
    hodName: string
  ): Promise<TimetableModificationRequest> {
    await this.initialize();
    if (!reason || !reason.trim()) {
      throw new Error('Mandatory reason required to reject timetable request.');
    }
    const idx = this.timetableRequests.findIndex((r) => r.id === requestId);
    if (idx === -1) throw new Error('Request not found.');

    const now = new Date().toISOString();
    this.timetableRequests[idx] = {
      ...this.timetableRequests[idx],
      status: 'REJECTED',
      reviewedBy: `${hodName} (HOD)`,
      reviewedAt: now,
      rejectionReason: reason.trim(),
    };
    await this.persistTimetableRequests();

    await this.logAudit({
      action: 'UPDATE_TIMETABLE',
      targetId: requestId,
      targetDescription: `Rejected timetable modification for ${this.timetableRequests[idx].facultyName}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      reason,
    });

    return this.timetableRequests[idx];
  }

  async getSaturdayScheduleConfig(): Promise<SaturdayScheduleConfig> {
    await this.initialize();
    return this.saturdayConfig;
  }

  async setSaturdayScheduleConfig(
    config: {
      isWorkingDay: boolean;
      followsWeekday?: DayOfWeek;
      reason?: string;
    },
    hodStaffId: string,
    hodName: string
  ): Promise<SaturdayScheduleConfig> {
    await this.initialize();
    const updated: SaturdayScheduleConfig = {
      id: `sat-cfg-${Date.now()}`,
      date: '2026-10-03',
      isWorkingDay: config.isWorkingDay,
      followsWeekday: config.isWorkingDay ? config.followsWeekday || 'Tuesday' : undefined,
      reason: config.isWorkingDay ? undefined : config.reason || 'Declared departmental academic holiday',
      decidedBy: hodStaffId,
      decidedAt: new Date().toISOString(),
    };

    this.saturdayConfig = updated;
    await this.persistSaturday();

    await this.logAudit({
      action: 'CONFIGURE_SATURDAY',
      targetId: updated.id,
      targetDescription: config.isWorkingDay
        ? `Configured Saturday as Working Day (follows ${config.followsWeekday} schedule)`
        : `Configured Saturday as Non-Working (${config.reason || 'Holiday'})`,
      performedBy: hodStaffId,
      performedByName: hodName,
    });

    return this.saturdayConfig;
  }

  // ---------------------------------------------------------------------------
  // 9. SUBSTITUTION MANAGEMENT & CONFLICT DETECTION
  // ---------------------------------------------------------------------------
  async getSubstitutions(departmentId?: string, dateStr?: string): Promise<SubstitutionItem[]> {
    await this.initialize();
    const targetDate = dateStr || todayDateStr;
    return this.substitutions.filter((s) => s.sessionDate === targetDate);
  }

  async checkSubstitutionConflict(
    facultyStaffId: string,
    periodId: PeriodId,
    sessionDate: string
  ): Promise<{ hasConflict: boolean; reason?: string }> {
    await mockTeachingService.initialize();

    // 1. Check if faculty has a regular teaching assignment in this period
    const existingAsg = await mockTeachingService.getCurrentAssignmentForPeriod(facultyStaffId, periodId);
    if (existingAsg) {
      return {
        hasConflict: true,
        reason: `${existingAsg.facultyName} already has regular teaching duty: ${existingAsg.className} • ${existingAsg.subjectName} (${existingAsg.periodId}).`,
      };
    }

    // 2. Check if faculty has declared unavailability in this period
    const isUnavail = mockTeachingService.isPeriodUnavailable(facultyStaffId, periodId, sessionDate);
    if (isUnavail) {
      return {
        hasConflict: true,
        reason: `Faculty is declared unavailable on ${sessionDate} for ${periodId}.`,
      };
    }

    // 3. Check if faculty is already assigned as substitute for another class in this period
    const existingSub = this.substitutions.find(
      (s) =>
        s.substituteFacultyId === facultyStaffId &&
        s.periodId === periodId &&
        s.sessionDate === sessionDate &&
        s.coverageStatus === 'ASSIGNED'
    );
    if (existingSub) {
      return {
        hasConflict: true,
        reason: `Faculty is already assigned as relief substitute for ${existingSub.className} (${existingSub.subjectName}).`,
      };
    }

    return { hasConflict: false };
  }

  async assignSubstitute(
    substitutionId: string,
    substituteFacultyId: string,
    hodStaffId: string,
    hodName: string
  ): Promise<SubstitutionItem> {
    await this.initialize();
    await mockTeachingService.initialize();
    await mockAuthService.initialize();

    const idx = this.substitutions.findIndex((s) => s.id === substitutionId);
    if (idx === -1) throw new Error('Substitution requirement not found.');

    const subItem = this.substitutions[idx];
    const allUsers = await mockAuthService.getAllUsers();
    const substituteUser = allUsers.find(
      (u) => u.staffId === substituteFacultyId || u.id === substituteFacultyId
    );
    if (!substituteUser) throw new Error('Substitute faculty not found.');

    // Conflict check
    const conflict = await this.checkSubstitutionConflict(
      substituteUser.staffId,
      subItem.periodId,
      subItem.sessionDate
    );

    const now = new Date().toISOString();
    this.substitutions[idx] = {
      ...subItem,
      substituteFacultyId: substituteUser.staffId,
      substituteFacultyName: substituteUser.fullName,
      coverageStatus: 'ASSIGNED',
      assignedBy: `${hodName} (HOD)`,
      assignedAt: now,
      hasConflictWarning: conflict.hasConflict,
      conflictReason: conflict.reason,
    };
    await this.persistSubstitutions();

    // UPDATE MOCK TEACHING SERVICE:
    // Insert temporary teaching assignment so the substitute faculty can immediately view and mark this session in their Faculty Portal!
    const tempAsg: TeachingAssignment = {
      id: `sub-asg-${Date.now()}`,
      facultyId: substituteUser.staffId,
      facultyName: substituteUser.fullName,
      homeDepartmentId: substituteUser.departmentId,
      homeDepartmentName: substituteUser.departmentName,
      teachingDepartmentId: 'dept-cse',
      teachingDepartmentName: 'Computer Science & Engineering',
      year: subItem.year,
      section: subItem.section,
      className: subItem.className,
      subjectCode: subItem.subjectCode,
      subjectName: `${subItem.subjectName} [SUBSTITUTE]`,
      periodId: subItem.periodId,
      dayOfWeek: 'Monday',
      room: subItem.room,
      regularFacultyName: subItem.regularFacultyName,
      isSubstitute: true,
    };

    await mockTeachingService.addAssignment(tempAsg);

    await this.logAudit({
      action: 'ASSIGN_SUBSTITUTE',
      targetId: substitutionId,
      targetDescription: `Assigned ${substituteUser.fullName} to cover ${subItem.className} (${subItem.subjectName}) for ${subItem.regularFacultyName}`,
      performedBy: hodStaffId,
      performedByName: hodName,
      details: { conflict: conflict.hasConflict ? conflict.reason : 'No conflict' },
    });

    return this.substitutions[idx];
  }

  // ---------------------------------------------------------------------------
  // 10. DEPARTMENT REPORTS & CALCULATIONS
  // ---------------------------------------------------------------------------
  async getDailyDepartmentMetrics(departmentId: string, dateStr?: string): Promise<DailyAttendanceMetric[]> {
    const sessions = await this.getDepartmentSessions(departmentId);
    const targetDate = dateStr || todayDateStr;
    const filtered = sessions.filter((s) => s.sessionDate === targetDate);

    return filtered.map((s) => {
      const eligible = s.totalStudents || 1;
      const attended = s.presentCount + s.odCount;
      const percentage = Math.min(100, Math.round((attended / eligible) * 100));

      return {
        periodId: s.periodId || 'P1',
        timeSlot: s.timeSlot,
        className: s.className || `${s.departmentName} Year ${s.year}`,
        subject: s.subjectName || s.subjectCode || 'General Lecture',
        facultyName: s.facultyName || 'Staff',
        academicStatus: s.academicStatus,
        totalStudents: s.totalStudents,
        present: s.presentCount,
        absent: s.absentCount,
        od: s.odCount,
        attendancePercentage: percentage,
      };
    });
  }

  async getStudentShortageList(departmentId: string): Promise<StudentAttendanceSummary[]> {
    await this.initialize();
    // Fetch students for all classes in the department (start with Year 3 Section A as default)
    const students = await AttendanceStorage.getStudentsForSection(departmentId, 3, 'A');

    // Return real student list with zero/unknown attendance – no fake numbers
    return students.map((stud) => {
      return {
        studentId: stud.id,
        regNo: stud.regNo,
        fullName: stud.fullName,
        className: 'CSE III-A',
        totalSessions: 0,
        attendedSessions: 0,
        percentage: 0,
        status: 'NORMAL' as const,
      };
    });
  }

  async getClassStudents(classId: string, departmentId?: string): Promise<HODClassStudentDetail[]> {
    await this.initialize();
    
    // Find the class item
    let targetClass = this.classes.find((c) => c.id === classId);
    let deptId = departmentId || targetClass?.departmentId || 'dept-cse';
    let year: AcademicYear = targetClass?.year || 3;
    let section = targetClass?.section || 'A';

    if (!targetClass) {
      // Parse from classId e.g. class-dept-mech-4-a or class-cse-3-a or sec-4-dept-mech-a
      const parts = classId.split('-');
      if (parts.length >= 4) {
        if (parts[1] === 'dept') {
          deptId = `dept-${parts[2]}`;
          year = (parseInt(parts[3], 10) || 3) as AcademicYear;
          section = parts[4]?.toUpperCase() || 'A';
        } else if (parts[0] === 'sec') {
          year = (parseInt(parts[1], 10) || 3) as AcademicYear;
          deptId = parts.slice(2, parts.length - 1).join('-');
          section = parts[parts.length - 1]?.toUpperCase() || 'A';
        } else {
          deptId = `dept-${parts[1]}`;
          year = (parseInt(parts[2], 10) || 3) as AcademicYear;
          section = parts[3]?.toUpperCase() || 'A';
        }
      }
    }

    if (!deptId.startsWith('dept-')) {
      deptId = `dept-${deptId}`;
    }

    const rawStudents = await AttendanceStorage.getStudentsForSection(deptId, year, section);

    // No fake/mock attendance percentages – show real data only (0 until sessions are marked)
    return rawStudents.map((stud, idx) => {
      const rollNum = idx + 1;
      const rollNo = rollNum < 10 ? `0${rollNum}` : `${rollNum}`;

      const isFemale =
        stud.fullName.toLowerCase().includes('priya') ||
        stud.fullName.toLowerCase().includes('divya') ||
        stud.fullName.toLowerCase().includes('meena') ||
        stud.fullName.toLowerCase().includes('anitha') ||
        stud.fullName.toLowerCase().includes('rekha') ||
        stud.fullName.toLowerCase().includes('kavitha');

      return {
        id: stud.id,
        regNo: stud.regNo,
        rollNo,
        fullName: stud.fullName,
        email: stud.email || `${stud.regNo.toLowerCase()}@student.college.edu`,
        phone: stud.phone || '',
        parentPhone: stud.parentPhone || '',
        avatarUrl: stud.avatarUrl,
        address: stud.address || '',
        gender: isFemale ? 'Female' : 'Male',
        category: ((stud as any).category || 'Day Scholar') as 'Day Scholar' | 'Hosteler',
        admissionQuota: ((stud as any).admissionQuota || 'Merit') as 'Merit' | 'Management' | 'Government',
        // No fake percentages — real sessions start at 0
        totalSessions: 0,
        attendedSessions: 0,
        absentSessions: 0,
        odSessions: 0,
        attendancePercentage: 0,
        attendanceStatus: 'NORMAL' as const,
        lastMarkedStatus: undefined,
      };
    });
  }
}

export const mockHODService = new MockHODService();

