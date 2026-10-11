export type AcademicYear = 1 | 2 | 3 | 4;

export type AttendanceStatus = 'P' | 'A' | 'OD';

export type AcademicStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REJECTED'
  | 'RESUBMITTED'
  | 'ACCEPTED'
  | 'FINAL';

export type TechnicalSyncStatus =
  | 'LOCAL'
  | 'PENDING_SYNC'
  | 'SYNCED'
  | 'SYNC_FAILED';

export type PeriodId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8';

export type PeriodType = 'PERIOD' | 'BREAK' | 'LUNCH' | 'BEFORE_HOURS' | 'AFTER_HOURS';

export interface PeriodSlot {
  id: PeriodId | 'BREAK' | 'LUNCH' | 'BEFORE' | 'AFTER';
  label: string;
  name: string;
  startTime: string; // HH:mm (24h)
  endTime: string;   // HH:mm (24h)
  type: PeriodType;
  periodNumber?: number; // 1 to 8
}

export interface Department {
  id: string;
  name: string;
  code: string;       // Abbreviation: e.g. 'CSE'
  deptCode: string;   // 3-digit numeric code: e.g. '104'
  icon: string;
  color: string;
}

export interface SectionItem {
  id: string;            // e.g. 'sec-cse-3-a'
  departmentId: string;  // e.g. 'dept-cse'
  departmentName?: string;
  departmentCode?: string;
  year: AcademicYear;    // 1 to 4
  section: string;       // e.g. 'A', 'B'
  name: string;          // e.g. 'Section A', 'Section B'
  studentCount: number;
  totalStudents?: number;
}

export type ClassItem = SectionItem;

export interface Student {
  id: string;
  departmentId: string;
  year: AcademicYear;
  section: string;       // e.g. 'A', 'B'
  regNo: string;
  fullName: string;
  name?: string;         // Alias for fullName
  rollNumber?: string;   // Alias for regNo / Roll No
  registrationNumber?: string; // Alias for regNo
  email: string;
  phone: string;
  parentPhone: string;
  address?: string;
  avatarUrl: string;
  classId?: string;
  attendancePercentage?: number;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
  markedAt: string;
}

export interface TeachingAssignment {
  id: string;
  facultyId: string;
  facultyName: string;
  homeDepartmentId: string;
  homeDepartmentName: string;
  teachingDepartmentId: string; // May differ from home department! e.g. CSE faculty teaching in ECE
  teachingDepartmentName: string;
  year: AcademicYear;
  section: string;
  className: string;           // e.g. 'ECE II-A' or 'CSE III-A'
  subjectCode: string;         // e.g. 'EC8393'
  subjectName: string;         // e.g. 'Digital Signal Processing'
  periodId: PeriodId;
  dayOfWeek: string;           // e.g. 'Monday'
  room: string;                // e.g. 'ECE Seminar Hall 2'
  regularFacultyName?: string;
  isSubstitute?: boolean;
}

export interface AttendanceSession {
  id: string;
  facultyId: string;
  facultyName?: string;
  regularFacultyName?: string;
  isSubstitute?: boolean;
  departmentId: string;
  departmentName: string;
  year: AcademicYear;
  section: string;
  className?: string;
  subjectCode?: string;
  subjectName?: string;
  periodId?: PeriodId;
  sessionDate: string;         // YYYY-MM-DD
  timeSlot: string;            // e.g. '08:30 - 09:20'
  academicStatus: AcademicStatus;
  syncStatus: TechnicalSyncStatus;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  odCount: number;
  rejectionReason?: string;
  hodReviewedAt?: string;
  hodReviewedBy?: string;
  createdAt: string;
  updatedAt: string;
  records: AttendanceRecord[];
  classId?: string;
  status?: string;             // Backward compatibility alias for academicStatus
}

export type AvailabilityType = 'AVAILABLE' | 'FULL_DAY_UNAVAILABLE' | 'PERIODS_UNAVAILABLE';

export interface FacultyAvailability {
  facultyId: string;
  date: string;
  type: AvailabilityType;
  unavailablePeriods: PeriodId[];
  notes?: string;
  updatedAt: string;
}

export interface ERPAppConfig {
  lockoutHours: number;
  latestVersion: string;
  minRequiredVersion: string;
  isCritical: boolean;
  releaseNotes?: string;
}

export interface FacultyProfile {
  id: string;
  fullName: string;
  title: string;
  employeeId: string;
  email: string;
  department: string;
  phone: string;
  avatarUrl: string;
}
