/**
 * =============================================================================
 * ATTENDANCE CALCULATIONS & ROSTER VALIDATION DOMAIN ENGINE
 * =============================================================================
 */

export type RollCallStatus = 'P' | 'A' | 'OD';

/**
 * Calculates official attendance percentage.
 * CRITICAL RULE: On Duty (OD) strictly counts as Present.
 */
export const calculateAttendanceRate = (
  presentCount: number,
  odCount: number,
  totalStudents: number
): number => {
  if (totalStudents <= 0) return 0;
  const effectivePresent = presentCount + odCount;
  const rate = Math.round((effectivePresent / totalStudents) * 100);
  return Math.min(100, Math.max(0, rate));
};

export const aggregateAttendanceStats = (
  records: Array<{ status: RollCallStatus }>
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
 * Validates that every student in the roster has been marked with a valid status.
 * Server rejects submission if any student is omitted.
 */
export const validateRosterCompletion = (
  rosterStudentIds: string[],
  submittedRecords: Array<{ studentId: string; status: string }>
): {
  isComplete: boolean;
  unmarkedCount: number;
  unmarkedStudentIds: string[];
} => {
  const submittedMap = new Map<string, string>();
  submittedRecords.forEach((r) => submittedMap.set(r.studentId, r.status));

  const unmarkedStudentIds: string[] = [];

  for (const id of rosterStudentIds) {
    const status = submittedMap.get(id);
    if (!status || !['P', 'A', 'OD'].includes(status)) {
      unmarkedStudentIds.push(id);
    }
  }

  return {
    isComplete: unmarkedStudentIds.length === 0,
    unmarkedCount: unmarkedStudentIds.length,
    unmarkedStudentIds,
  };
};
