/**
 * =============================================================================
 * API CLIENT TYPES & DTO DEFINITIONS
 * Campus ERP Frontend-to-Backend Contract
 * =============================================================================
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface AuthUserDTO {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  role: 'SUPERADMIN' | 'PRINCIPAL' | 'HOD' | 'FACULTY';
  homeDepartmentId?: string;
  isCC: boolean;
  ccClassId?: string;
  membershipStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDTO;
}

export interface RegisterResponseData {
  message: string;
  user: {
    id: string;
    staffId: string;
    fullName: string;
    email: string;
    role: 'FACULTY' | 'HOD';
    membershipStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  };
}

export interface BackendStudentDTO {
  id: string;
  regNo: string;
  fullName: string;
  email: string;
  phone?: string;
  parentPhone: string;
  address?: string;
  membershipId: string;
}

export interface BackendRosterResponse {
  classId: string;
  classLabel: string;
  totalEnrolled: number;
  students: BackendStudentDTO[];
}

export interface BackendAttendanceRecordDTO {
  id: string;
  sessionId: string;
  studentId: string;
  membershipId: string;
  status: 'P' | 'A' | 'OD';
  remarks?: string;
  markedAt: string;
}

export interface BackendAttendanceSessionDTO {
  id: string;
  classId: string;
  subjectId: string;
  facultyId: string;
  regularFacultyId: string;
  isSubstitute: boolean;
  substitutionId?: string;
  periodId: string;
  sessionDate: string;
  academicStatus: 'DRAFT' | 'SUBMITTED' | 'REJECTED' | 'RESUBMITTED' | 'ACCEPTED' | 'FINAL';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  odCount: number;
  rejectionReason?: string;
  hodReviewedBy?: string;
  hodReviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  records: BackendAttendanceRecordDTO[];
}

export interface SubmitSessionPayload {
  assignmentId: string;
  periodId: string;
  records: Array<{
    studentId: string;
    status: 'P' | 'A' | 'OD';
    remarks?: string;
  }>;
  clientOperationId?: string;
}

export interface SubmitSessionResponseData {
  session: BackendAttendanceSessionDTO;
  attendanceRate: number;
  effectivePresentCount: number;
}

export interface CCEditPayload {
  edits: Array<{
    studentId: string;
    fromStatus: 'P' | 'A' | 'OD';
    toStatus: 'P' | 'A' | 'OD';
  }>;
}

export interface CCEditResponseData {
  message: string;
  usedEdits: number;
  remainingEdits: number;
  session: BackendAttendanceSessionDTO;
}

export interface HODReviewEditPayload {
  edits: Array<{
    studentId: string;
    status: 'P' | 'A' | 'OD';
    remarks?: string;
  }>;
  reason: string;
}

export interface SectionTransferRequestPayload {
  studentId: string;
  fromClassId: string;
  toClassId: string;
  reason: string;
}

export interface AssignSubstitutePayload {
  sessionDate: string;
  periodId: string;
  classId: string;
  subjectId: string;
  regularFacultyId: string;
  substituteFacultyId: string;
  notes?: string;
}
