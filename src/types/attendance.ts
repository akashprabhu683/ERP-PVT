export type AcademicYear = 1 | 2 | 3 | 4;

export type AttendanceStatus = 'P' | 'A';

export interface Department {
  id: string;
  name: string;
  code: string;
  icon: string;
  color: string;
}

export interface ClassItem {
  id: string;
  departmentId: string;
  name: string; // e.g. 'Class A', 'Class B'
  year: AcademicYear;
  studentCount: number;
  academicYear: string;
}

export interface Student {
  id: string;
  classId: string;
  rollNo: string;
  prnNo: string;
  fullName: string;
  email: string;
  phone: string;
  parentPhone: string;
  avatarUrl: string;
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
  classId: string;
  className: string;
  departmentName: string;
  year: AcademicYear;
  sessionDate: string; // YYYY-MM-DD
  timeSlot: string;    // e.g. '10:05 AM'
  status: 'completed' | 'draft';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  createdAt: string;
  updatedAt: string;
  records: AttendanceRecord[];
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
