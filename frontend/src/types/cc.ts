import { AcademicYear, AttendanceStatus } from './attendance';

// ─── CC Assignment ────────────────────────────────────────────────────────────

export interface CCAssignment {
  id: string;
  facultyId: string; // staffId of the CC (e.g. 'CC001')
  facultyName: string;
  departmentId: string;
  departmentName: string;
  year: AcademicYear;
  section: string;
  classLabel: string; // e.g. 'CSE III-A'
  sectionId: string;  // e.g. 'sec-3-cse-a'
  isActive: boolean;
  assignedAt: string; // ISO
}

// ─── Class Membership ─────────────────────────────────────────────────────────

export type MembershipChangeReason =
  | 'INITIAL_ENROLL'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'CC_ADDED'
  | 'CC_DEACTIVATED';

export interface ClassMembership {
  id: string;
  studentId: string;
  sectionId: string;           // e.g. 'sec-3-cse-a'
  classLabel: string;           // e.g. 'CSE III-A'
  departmentId: string;
  departmentName: string;
  year: AcademicYear;
  section: string;
  isActive: boolean;            // false = deactivated (hidden from active roster, history preserved)
  joinedAt: string;             // ISO
  leftAt?: string;              // ISO — set when student is deactivated / transferred out
  changeReason: MembershipChangeReason;
  changedBy?: string;           // staffId of CC or HOD who made the change
  notes?: string;
}

// ─── Section Transfer ─────────────────────────────────────────────────────────

export type TransferStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TransferRequest {
  id: string;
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
  status: TransferStatus;
  requestedBy: string;  // CC staffId
  requestedAt: string;  // ISO
  reviewedBy?: string;  // HOD staffId or name
  reviewedAt?: string;  // ISO
  effectiveDate?: string; // YYYY-MM-DD — set by HOD on approval
  rejectionReason?: string;
}

// ─── CC Attendance Edit Allowance ─────────────────────────────────────────────

export interface CCAttendanceEdit {
  id: string;
  sessionId: string;
  studentId: string;
  editedBy: string;   // CC staffId
  editedAt: string;   // ISO
  fromStatus: AttendanceStatus;
  toStatus: AttendanceStatus;
  isSameValue: boolean; // true = does NOT consume edit count
}

export interface CCEditAllowance {
  sessionId: string;
  maxEdits: number;   // Always 2
  usedEdits: number;  // Incremented only for non-same-value edits
  editsHistory: CCAttendanceEdit[];
}

// ─── Excel Import ─────────────────────────────────────────────────────────────

export type ImportRowStatus = 'VALID' | 'INVALID' | 'DUPLICATE';

export interface ImportedStudentRow {
  rowIndex: number;
  regNo: string;
  fullName: string;
  email?: string;
  phone?: string;
  parentPhone?: string;
  status: ImportRowStatus;
  errors: string[];
}

export type ImportSessionStatus = 'IDLE' | 'PREVIEWING' | 'IMPORTING' | 'DONE' | 'ERROR';

export interface ImportSession {
  id: string;
  sectionId: string;
  classLabel: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rows: ImportedStudentRow[];
  importedAt?: string; // ISO — set after confirm
  importedBy: string;  // CC staffId
  status: ImportSessionStatus;
}

// ─── Student Leave & On-Duty (OD) ─────────────────────────────────────────────

export type LeaveODType = 'LEAVE' | 'OD';
export type LeaveODStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StudentLeaveODRecord {
  id: string;
  studentId: string;
  studentName: string;
  regNo: string;
  rollNo?: string;
  sectionId: string;
  classLabel: string;
  type: LeaveODType;
  reason: string;
  date: string; // YYYY-MM-DD
  periodsText: string; // 'Full Day', 'P1 - P4', 'P3 - P5', etc.
  status: LeaveODStatus;
  appliedAt: string;
  approvedBy?: string;
  notes?: string;
}

// ─── Class Timetable / Schedule ───────────────────────────────────────────────

export interface ClassTimetableSlot {
  id: string;
  periodId: string; // P1, P2, P3, P4, LUNCH, P5, P6, P7
  periodTime: string; // e.g. '08:30 - 09:20'
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  facultyStaffId: string;
  room: string;
  isLab?: boolean;
  dayOfWeek: string;
}

