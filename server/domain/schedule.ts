/**
 * =============================================================================
 * CENTRALIZED PERIOD SCHEDULE & TEMPORAL WINDOW RULES
 * Single-College Scope — Asia/Kolkata Authoritative Time
 * =============================================================================
 */

export type PeriodId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8';
export type SlotType = 'PERIOD' | 'BREAK' | 'LUNCH';

export interface ScheduleSlot {
  id: PeriodId | 'BREAK' | 'LUNCH';
  label: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  type: SlotType;
  periodNumber?: number;
}

export const COLLEGE_PERIODS: ScheduleSlot[] = [
  {
    id: 'P1',
    label: 'Period 1',
    name: 'Period 1 (08:30 - 09:20)',
    startTime: '08:30',
    endTime: '09:20',
    type: 'PERIOD',
    periodNumber: 1,
  },
  {
    id: 'P2',
    label: 'Period 2',
    name: 'Period 2 (09:20 - 10:10)',
    startTime: '09:20',
    endTime: '10:10',
    type: 'PERIOD',
    periodNumber: 2,
  },
  {
    id: 'P3',
    label: 'Period 3',
    name: 'Period 3 (10:10 - 11:00)',
    startTime: '10:10',
    endTime: '11:00',
    type: 'PERIOD',
    periodNumber: 3,
  },
  {
    id: 'BREAK',
    label: 'Tea Break',
    name: 'Morning Break (11:00 - 11:15)',
    startTime: '11:00',
    endTime: '11:15',
    type: 'BREAK',
  },
  {
    id: 'P4',
    label: 'Period 4',
    name: 'Period 4 (11:15 - 12:00)',
    startTime: '11:15',
    endTime: '12:00',
    type: 'PERIOD',
    periodNumber: 4,
  },
  {
    id: 'P5',
    label: 'Period 5',
    name: 'Period 5 (12:00 - 12:45)',
    startTime: '12:00',
    endTime: '12:45',
    type: 'PERIOD',
    periodNumber: 5,
  },
  {
    id: 'LUNCH',
    label: 'Lunch Break',
    name: 'Lunch Interval (12:45 - 13:15)',
    startTime: '12:45',
    endTime: '13:15',
    type: 'LUNCH',
  },
  {
    id: 'P6',
    label: 'Period 6',
    name: 'Period 6 (13:15 - 14:00)',
    startTime: '13:15',
    endTime: '14:00',
    type: 'PERIOD',
    periodNumber: 6,
  },
  {
    id: 'P7',
    label: 'Period 7',
    name: 'Period 7 (14:00 - 14:45)',
    startTime: '14:00',
    endTime: '14:45',
    type: 'PERIOD',
    periodNumber: 7,
  },
  {
    id: 'P8',
    label: 'Period 8',
    name: 'Period 8 (14:45 - 15:30)',
    startTime: '14:45',
    endTime: '15:30',
    type: 'PERIOD',
    periodNumber: 8,
  },
];

export const TEACHING_PERIODS = COLLEGE_PERIODS.filter((p): p is ScheduleSlot & { id: PeriodId; periodNumber: number } => p.type === 'PERIOD');

export const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Get current time in Asia/Kolkata timezone.
 */
export const getServerTimeInKolkata = (referenceDate?: Date): {
  dateStr: string;
  timeStr: string;
  minutesFromMidnight: number;
} => {
  const d = referenceDate || new Date();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(d);
  const partMap: Record<string, string> = {};
  parts.forEach((p) => { partMap[p.type] = p.value; });

  const dateStr = `${partMap.year}-${partMap.month}-${partMap.day}`;
  const timeStr = `${partMap.hour}:${partMap.minute}`;
  const minutesFromMidnight = parseInt(partMap.hour, 10) * 60 + parseInt(partMap.minute, 10);

  return { dateStr, timeStr, minutesFromMidnight };
};

/**
 * Checks whether the 15-minute grace period has passed.
 */
export const isGracePeriodExpired = (startTime: string, referenceTimeStr?: string): boolean => {
  const currentMinutes = referenceTimeStr ? timeToMinutes(referenceTimeStr) : getServerTimeInKolkata().minutesFromMidnight;
  const periodStartMinutes = timeToMinutes(startTime);
  return currentMinutes > periodStartMinutes + 15;
};

/**
 * Evaluates whether HOD can edit/review a session based on the period window rule:
 * - HOD access continues until the end of the FOLLOWING teaching period (skipping breaks).
 * - After permitted boundary, session locks as FINAL.
 */
export const evaluateHODEditingWindow = (
  periodId: string,
  sessionDateStr: string,
  currentDateOverride?: { dateStr: string; timeStr: string }
): {
  canEdit: boolean;
  reason?: string;
  followingPeriodEndTime: string;
} => {
  const current = currentDateOverride || getServerTimeInKolkata();

  // Past date sessions are permanently locked
  if (sessionDateStr < current.dateStr) {
    return {
      canEdit: false,
      reason: 'Past calendar date attendance submissions are permanently locked as FINAL.',
      followingPeriodEndTime: '15:30',
    };
  }

  const periodIndex = COLLEGE_PERIODS.findIndex((p) => p.id === periodId);
  if (periodIndex === -1) {
    return { canEdit: true, followingPeriodEndTime: '15:30' };
  }

  // Find the following TEACHING period end time (skipping breaks)
  let followingPeriodEnd = '15:30';
  for (let i = periodIndex + 1; i < COLLEGE_PERIODS.length; i++) {
    if (COLLEGE_PERIODS[i].type === 'PERIOD') {
      followingPeriodEnd = COLLEGE_PERIODS[i].endTime;
      break;
    }
  }

  const currentMinutes = timeToMinutes(current.timeStr);
  const boundaryMinutes = timeToMinutes(followingPeriodEnd);

  if (currentMinutes > boundaryMinutes) {
    return {
      canEdit: false,
      reason: `Permitted HOD editing window expired at the end of the following period (${followingPeriodEnd} IST).`,
      followingPeriodEndTime: followingPeriodEnd,
    };
  }

  return {
    canEdit: true,
    followingPeriodEndTime: followingPeriodEnd,
  };
};
