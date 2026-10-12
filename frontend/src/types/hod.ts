import { AcademicYear, AttendanceRecord, AttendanceSession, PeriodId } from './attendance';
import { User } from './auth';

// --- Timetable Types ---
export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export interface TimetableSlot {
  id: string;
  dayOfWeek: DayOfWeek;
  periodId: PeriodId;
  subjectCode: string;
  subjectName: string;
  facultyId: string;
  facultyName: string;
  room: string;
  className: string; // e.g. 'CSE III-A'
  year: AcademicYear;
  section: string;
  isLab?: boolean;
}

export type TimetableVersionStatus = 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'ARCHIVED';

export interface TimetableVersion {
  id: string;
  departmentId: string;
  academicYear: AcademicYear;
  semester: number;
  versionNumber: string; // e.g. 'v1.0', 'v1.1'
  status: TimetableVersionStatus;
  effectiveFrom: string; // YYYY-MM-DD
  slots: TimetableSlot[];
  createdDate: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
}

export type TimetableChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TimetableModificationRequest {
  id: string;
  facultyId: string;
  facultyName: string;
  departmentId: string;
  className: string;
  subjectCode: string;
  currentDay: DayOfWeek;
  currentPeriodId: PeriodId;
  requestedDay: DayOfWeek;
  requestedPeriodId: PeriodId;
  reason: string;
  status: TimetableChangeRequestStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface SaturdayScheduleConfig {
  id: string;
  date: string; // YYYY-MM-DD of upcoming Saturday
  isWorkingDay: boolean;
  followsWeekday?: DayOfWeek; // e.g. 'Monday', 'Tuesday'
  reason?: string; // Reason if non-working
  decidedBy: string; // HOD staffId
  decidedAt: string;
}

// --- Substitution Types ---
export type CoverageStatus = 'UNASSIGNED' | 'ASSIGNED' | 'CANCELLED';

export interface SubstitutionItem {
  id: string;
  sessionDate: string; // YYYY-MM-DD
  periodId: PeriodId;
  timeSlot: string;
  className: string;
  year: AcademicYear;
  section: string;
  subjectCode: string;
  subjectName: string;
  room: string;
  regularFacultyId: string;
  regularFacultyName: string;
  substituteFacultyId?: string;
  substituteFacultyName?: string;
  coverageStatus: CoverageStatus;
  assignedBy?: string;
  assignedAt?: string;
  notes?: string;
  hasConflictWarning?: boolean;
  conflictReason?: string;
}

export interface FacultyDutyStatus {
  facultyId: string;
  facultyName: string;
  email: string;
  designation: string;
  status: 'AVAILABLE' | 'BUSY' | 'SUBSTITUTE_ASSIGNED' | 'ON_LEAVE';
  currentSlotActivity?: string;
}

// --- Class Management Types ---
export interface DepartmentClassItem {
  id: string; // e.g. 'class-cse-3-a'
  departmentId: string;
  departmentName: string;
  year: AcademicYear;
  section: string; // 'A', 'B'
  label: string; // 'CSE III-A'
  room: string;
  capacity: number;
  enrolledStudentsCount: number;
  classCoordinatorId?: string;
  classCoordinatorName?: string;
  isActive: boolean;
  createdAt: string;
}

// --- HOD Audit Log ---
export interface HODAuditLogEntry {
  id: string;
  action: 'ACCEPT_ATTENDANCE' | 'REJECT_ATTENDANCE' | 'EDIT_ATTENDANCE' | 'APPROVE_MEMBERSHIP' | 'REJECT_MEMBERSHIP' | 'REGISTER_FACULTY' | 'ASSIGN_CC' | 'APPROVE_TRANSFER' | 'REJECT_TRANSFER' | 'ASSIGN_SUBSTITUTE' | 'UPDATE_TIMETABLE' | 'CONFIGURE_SATURDAY';
  targetId: string;
  targetDescription: string;
  performedBy: string; // Staff ID
  performedByName: string;
  timestamp: string;
  details?: Record<string, any>;
  reason?: string;
}

// --- Report Types ---
export interface DailyAttendanceMetric {
  periodId: PeriodId;
  timeSlot: string;
  className: string;
  subject: string;
  facultyName: string;
  academicStatus: string;
  totalStudents: number;
  present: number;
  absent: number;
  od: number;
  attendancePercentage: number;
}

export interface StudentAttendanceSummary {
  studentId: string;
  regNo: string;
  fullName: string;
  className: string;
  totalSessions: number;
  attendedSessions: number; // Present + OD
  percentage: number;
  status: 'EXEMPLARY' | 'NORMAL' | 'SHORTAGE'; // < 75% is Shortage
}

export interface HODClassStudentDetail {
  id: string;
  regNo: string;
  rollNo: string;
  fullName: string;
  email: string;
  phone: string;
  parentPhone: string;
  avatarUrl?: string;
  address?: string;
  gender: 'Male' | 'Female';
  category: 'Day Scholar' | 'Hosteler';
  admissionQuota: 'Merit' | 'Management' | 'Government';
  totalSessions: number;
  attendedSessions: number;
  absentSessions: number;
  odSessions: number;
  attendancePercentage: number;
  attendanceStatus: 'EXEMPLARY' | 'NORMAL' | 'SHORTAGE';
  lastMarkedStatus?: 'P' | 'A' | 'OD';
}
