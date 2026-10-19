import { User } from '../../types/auth';
import { Department, SectionItem, Student, AttendanceSession } from '../../types/attendance';

export interface ERPSummaryMetrics {
  totalStaff: number;
  principalCount: number;
  hodCount: number;
  ccCount: number;
  facultyCount: number;
  pendingStaffCount: number;
  rejectedStaffCount: number;
  
  totalDepartments: number;
  totalClasses: number;
  totalSections: number;
  totalStudents: number;
  
  totalAttendanceSessions: number;
  todaySessionsCount: number;
  overallAttendancePercentage: number;
  
  offlineQueueCount: number;
  googleSheetSyncStatus: {
    isConfigured: boolean;
    lastSyncedAt?: string;
    syncedStudentsCount: number;
  };
  storageMetrics: {
    totalKeys: number;
    estimatedSizeBytes: number;
    formattedSize: string;
  };
  dailyTrend?: Array<{ date: string; percentage: number }>;
}

export interface DepartmentFullOverview {
  department: Department;
  hod?: User;
  facultyCount: number;
  classesCount: number;
  sectionsCount: number;
  studentsCount: number;
  studentCount?: number;
  todaySessionsCount?: number;
  attendancePercentage: number;
  pendingReviewsCount?: number;
  sections: SectionItem[];
  classes?: SectionItem[];
}

export interface ClassSectionOverview {
  id: string;
  departmentId: string;
  departmentName: string;
  departmentCode?: string;
  year: number;
  section: string;
  code: string;
  name: string;
  ccUser?: User;
  classCoordinator?: User | { name: string; staffId?: string };
  studentsCount: number;
  studentCount?: number;
  totalStudents?: number;
  averageAttendance: number;
  timetableImportStatus?: string;
  lastAttendanceSessionDate?: string;
  todayAttendancePercentage?: number;
}

export interface StorageKeyInfo {
  key: string;
  description: string;
  sizeBytes: number;
  formattedSize: string;
  itemCount: number;
  rawJsonPreview: string;
}

export interface SectionTransferItem {
  id: string;
  studentId: string;
  studentName?: string;
  studentRegNo?: string;
  fromClassId: string;
  fromClassLabel?: string;
  fromClassName?: string;
  toClassId: string;
  toClassLabel?: string;
  toClassName?: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  requestedByName?: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  effectiveDate?: string;
  rejectionReason?: string;
}

export interface FacultySubstitutionItem {
  id: string;
  sessionDate: string;
  periodId: string;
  classId: string;
  classLabel?: string;
  className?: string;
  subjectId: string;
  subjectName?: string;
  regularFacultyId: string;
  regularFacultyName?: string;
  substituteFacultyId?: string;
  substituteFacultyName?: string;
  coverageStatus: 'UNASSIGNED' | 'ASSIGNED' | 'CANCELLED';
  assignedBy?: string;
  assignedByName?: string;
  assignedAt?: string;
  notes?: string;
  hasConflictWarning: boolean;
  conflictReason?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  action: string;
  targetType: string;
  targetId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  details?: Record<string, any>;
  reason?: string;
  ipAddress?: string;
}
