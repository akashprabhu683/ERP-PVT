import { AttendanceRecord, AttendanceStatus } from '../types/attendance';

/**
 * Calculates the official academic attendance percentage.
 * CRITICAL RULE: On Duty (OD) counts as Present for attendance percentage calculations.
 */
export const calculateAttendanceRate = (
  presentCount: number,
  odCount: number,
  totalStudents: number
): number => {
  if (totalStudents <= 0) return 0;
  // OD counts as Present
  const effectivePresent = presentCount + odCount;
  const rate = Math.round((effectivePresent / totalStudents) * 100);
  return Math.min(100, Math.max(0, rate));
};

/**
 * Aggregates attendance records into status counts and official percentage.
 */
export const aggregateAttendanceStats = (
  records: AttendanceRecord[] | { status: AttendanceStatus }[]
): {
  presentCount: number;
  absentCount: number;
  odCount: number;
  totalStudents: number;
  effectivePresentCount: number;
  attendanceRate: number;
} => {
  let presentCount = 0;
  let absentCount = 0;
  let odCount = 0;

  for (const r of records) {
    if (r.status === 'P') presentCount++;
    else if (r.status === 'A') absentCount++;
    else if (r.status === 'OD') odCount++;
  }

  const totalStudents = records.length;
  const effectivePresentCount = presentCount + odCount;
  const attendanceRate = calculateAttendanceRate(presentCount, odCount, totalStudents);

  return {
    presentCount,
    absentCount,
    odCount,
    totalStudents,
    effectivePresentCount,
    attendanceRate,
  };
};

/**
 * Checks whether all students in the roster have been assigned a valid status.
 * Submission must be blocked while any student remains unmarked.
 */
export const validateRosterCompletion = (
  studentIds: string[],
  statusMap: Record<string, AttendanceStatus | undefined>
): {
  isComplete: boolean;
  unmarkedCount: number;
  unmarkedStudentIds: string[];
} => {
  const unmarkedStudentIds: string[] = [];

  for (const id of studentIds) {
    const status = statusMap[id];
    if (status !== 'P' && status !== 'A' && status !== 'OD') {
      unmarkedStudentIds.push(id);
    }
  }

  return {
    isComplete: unmarkedStudentIds.length === 0,
    unmarkedCount: unmarkedStudentIds.length,
    unmarkedStudentIds,
  };
};

/**
 * Academic Status display helpers and colors.
 */
export const getAcademicStatusConfig = (
  status: string
): {
  label: string;
  variant: 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'purple';
  description: string;
} => {
  switch (status) {
    case 'DRAFT':
      return {
        label: 'Draft',
        variant: 'neutral',
        description: 'Editable and ready for submission',
      };
    case 'SUBMITTED':
      return {
        label: 'Submitted',
        variant: 'info',
        description: 'Awaiting HOD verification & sign-off',
      };
    case 'REJECTED':
      return {
        label: 'Rejected by HOD',
        variant: 'danger',
        description: 'Corrections required by HOD review',
      };
    case 'RESUBMITTED':
      return {
        label: 'Resubmitted',
        variant: 'purple',
        description: 'Corrected and awaiting re-review',
      };
    case 'ACCEPTED':
      return {
        label: 'Accepted',
        variant: 'success',
        description: 'Academically verified and approved',
      };
    case 'FINAL':
      return {
        label: 'Locked Final',
        variant: 'primary',
        description: 'Finalized and permanently locked',
      };
    default:
      return {
        label: status,
        variant: 'neutral',
        description: '',
      };
  }
};

/**
 * Technical Sync Status display helpers.
 */
export const getSyncStatusConfig = (
  syncStatus: string
): {
  label: string;
  color: string;
  icon: string;
} => {
  switch (syncStatus) {
    case 'SYNCED':
      return {
        label: 'Cloud Synced',
        color: '#10B981',
        icon: 'cloud-done-outline',
      };
    case 'PENDING_SYNC':
      return {
        label: 'Queued to Sync',
        color: '#D97706',
        icon: 'cloud-upload-outline',
      };
    case 'SYNC_FAILED':
      return {
        label: 'Sync Retry Pending',
        color: '#EF4444',
        icon: 'cloud-offline-outline',
      };
    case 'LOCAL':
    default:
      return {
        label: 'Local Device',
        color: '#64748B',
        icon: 'phone-portrait-outline',
      };
  }
};
