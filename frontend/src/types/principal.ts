import { AcademicYear, AttendanceSession, PeriodId } from './attendance';

export interface CollegeDashboardMetrics {
  totalDepartments: number;
  activeClassesCount: number;
  totalStudentsCount: number;
  totalFacultyCount: number;
  todayExpectedSessions: number;
  todaySubmittedSessions: number;
  todayAcceptedSessions: number;
  collegeCompletionPercentage: number;
  collegeAverageAttendanceRate: number;
  totalCondonationShortages: number;
  unassignedSubstitutionsCount: number;
}

export interface DepartmentSummaryItem {
  departmentId: string;
  name: string;
  code: string;
  deptCode: string;
  color: string;
  icon: string;
  hodName: string;
  hodStaffId: string;
  facultyCount: number;
  studentCount: number;
  activeClassesCount: number;
  attendanceCompletionPercentage: number;
  todayAttendanceRate: number;
  todaySubmittedSessions: number;
  todayAcceptedSessions: number;
  todayExpectedSessions: number;
  pendingReviewsCount: number;
  syncStatus: 'SYNCED' | 'PENDING_SYNC' | 'LOCAL';
}

export interface DepartmentDetailData {
  summary: DepartmentSummaryItem;
  classes: Array<{
    id: string;
    label: string;
    year: AcademicYear;
    section: string;
    room: string;
    coordinatorName?: string;
    enrolledCount: number;
  }>;
  recentSessions: AttendanceSession[];
  pendingReviews: AttendanceSession[];
  dutyFacultyCount: number;
  onLeaveFacultyCount: number;
  activeSubstitutionsCount: number;
}

export interface CollegeActivityItem {
  id: string;
  eventType:
    | 'ATTENDANCE_SUBMITTED'
    | 'ATTENDANCE_APPROVED'
    | 'ATTENDANCE_REJECTED'
    | 'ATTENDANCE_EDITED'
    | 'TIMETABLE_MODIFIED'
    | 'SUBSTITUTION_ASSIGNED'
    | 'MEMBERSHIP_DECISION'
    | 'TRANSFER_DECISION';
  departmentId: string;
  departmentName: string;
  actor: string;
  description: string;
  timestamp: string;
  details?: Record<string, any>;
}

export interface CollegeAttendanceFilter {
  departmentId?: string;
  date?: string;
  academicYear?: AcademicYear;
  academicStatus?: string;
  searchQuery?: string;
}

export interface CollegeReportItem {
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  totalSessions: number;
  totalPresent: number;
  totalAbsent: number;
  totalOD: number;
  attendancePercentage: number;
  shortageStudentsCount: number;
  exemplaryStudentsCount: number;
  status: 'EXEMPLARY' | 'NORMAL' | 'WARNING';
}

export interface CondonationStudentItem {
  studentId: string;
  regNo: string;
  fullName: string;
  departmentName: string;
  className: string;
  attendedSessions: number;
  totalSessions: number;
  percentage: number;
  status: 'SHORTAGE' | 'CRITICAL';
}
