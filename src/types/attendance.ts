export type AcademicYear = 1 | 2 | 3 | 4;

export type AttendanceStatus = 'P' | 'A';

export interface Department {
  id: string;
  name: string;
  code: string;       // Abbreviation: e.g. 'CSE'
  deptCode?: string;  // 3-digit numeric code: e.g. '104'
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
}

// Backward-compatibility alias
export type ClassItem = SectionItem;

export interface Student {
  id: string;
  departmentId: string;
  year: AcademicYear;
  section: string;       // e.g. 'A', 'B'
  regNo: string;
  fullName: string;
  email: string;
  phone: string;
  parentPhone: string;
  address?: string;
  avatarUrl: string;
  classId?: string;      // Optional backwards compatibility
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
  markedAt: string;
}

export interface AttendanceSession {
  id: string;
  facultyId: string;
  departmentId: string;
  departmentName: string;
  year: AcademicYear;
  section: string;       // e.g. 'A', 'B'
  sessionDate: string;   // YYYY-MM-DD
  timeSlot: string;      // e.g. '10:05 AM'
  status: 'completed' | 'draft';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  createdAt: string;
  updatedAt: string;
  records: AttendanceRecord[];
  classId?: string;      // Optional backwards compatibility
  className?: string;    // Optional backwards compatibility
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
