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
}

export interface DepartmentFullOverview {
  department: Department;
  hod?: User;
  facultyCount: number;
  classesCount: number;
  sectionsCount: number;
  studentsCount: number;
  attendancePercentage: number;
  sections: SectionItem[];
}

export interface ClassSectionOverview {
  id: string;
  departmentId: string;
  departmentName: string;
  year: number;
  section: string;
  code: string;
  name: string;
  ccUser?: User;
  studentsCount: number;
  averageAttendance: number;
}

export interface StorageKeyInfo {
  key: string;
  description: string;
  sizeBytes: number;
  formattedSize: string;
  itemCount: number;
  rawJsonPreview: string;
}
