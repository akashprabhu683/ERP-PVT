import { PeriodId, PeriodSlot, PeriodType } from '../types/attendance';

export const COLLEGE_PERIODS: PeriodSlot[] = [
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

export type PeriodOverrideValue =
  | 'LIVE'
  | 'P1'
  | 'P2'
  | 'P3'
  | 'BREAK'
  | 'P4'
  | 'P5'
  | 'LUNCH'
  | 'P6'
  | 'P7'
  | 'P8'
  | 'AFTER';

// Helper to convert "HH:mm" to minutes from midnight
const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

// Current in-memory mock period override state
let currentOverride: PeriodOverrideValue = 'P1'; // Default to P1 so reviewers immediately see active teaching session!

type OverrideListener = (val: PeriodOverrideValue) => void;
const listeners: Set<OverrideListener> = new Set();

export const PeriodScheduleService = {
  getOverride(): PeriodOverrideValue {
    return currentOverride;
  },

  setOverride(override: PeriodOverrideValue) {
    currentOverride = override;
    listeners.forEach((fn) => fn(override));
  },

  subscribe(listener: OverrideListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /**
   * Resolves the current active slot (respecting mock override or system time).
   */
  resolveCurrentSlot(): {
    slot: PeriodSlot | null;
    statusText: string;
    isTeachingPeriod: boolean;
    isBreakOrLunch: boolean;
    isOutsideHours: boolean;
    isOverridden: boolean;
    overrideValue: PeriodOverrideValue;
  } {
    if (currentOverride !== 'LIVE') {
      if (currentOverride === 'AFTER') {
        return {
          slot: null,
          statusText: 'College Hours Concluded (Post 15:30)',
          isTeachingPeriod: false,
          isBreakOrLunch: false,
          isOutsideHours: true,
          isOverridden: true,
          overrideValue: currentOverride,
        };
      }

      const found = COLLEGE_PERIODS.find((p) => p.id === currentOverride);
      if (found) {
        const isTeaching = found.type === 'PERIOD';
        const isBreak = found.type === 'BREAK' || found.type === 'LUNCH';
        return {
          slot: found,
          statusText: found.name,
          isTeachingPeriod: isTeaching,
          isBreakOrLunch: isBreak,
          isOutsideHours: false,
          isOverridden: true,
          overrideValue: currentOverride,
        };
      }
    }

    // LIVE System Time calculation (IST)
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Check college bounds
    const startMinutes = timeToMinutes('08:30');
    const endMinutes = timeToMinutes('15:30');

    if (currentMinutes < startMinutes) {
      return {
        slot: null,
        statusText: 'Before College Hours (Opens 08:30)',
        isTeachingPeriod: false,
        isBreakOrLunch: false,
        isOutsideHours: true,
        isOverridden: false,
        overrideValue: 'LIVE',
      };
    }

    if (currentMinutes >= endMinutes) {
      return {
        slot: null,
        statusText: 'College Hours Concluded (Post 15:30)',
        isTeachingPeriod: false,
        isBreakOrLunch: false,
        isOutsideHours: true,
        isOverridden: false,
        overrideValue: 'LIVE',
      };
    }

    for (const slot of COLLEGE_PERIODS) {
      const sMin = timeToMinutes(slot.startTime);
      const eMin = timeToMinutes(slot.endTime);

      if (currentMinutes >= sMin && currentMinutes < eMin) {
        return {
          slot,
          statusText: slot.name,
          isTeachingPeriod: slot.type === 'PERIOD',
          isBreakOrLunch: slot.type === 'BREAK' || slot.type === 'LUNCH',
          isOutsideHours: false,
          isOverridden: false,
          overrideValue: 'LIVE',
        };
      }
    }

    return {
      slot: null,
      statusText: 'Free Slot',
      isTeachingPeriod: false,
      isBreakOrLunch: false,
      isOutsideHours: false,
      isOverridden: false,
      overrideValue: 'LIVE',
    };
  },

  /**
   * Retrieves remaining upcoming teaching periods for today following the current period.
   */
  getRemainingPeriods(currentPeriodId?: string): PeriodSlot[] {
    if (!currentPeriodId) return COLLEGE_PERIODS.filter((p) => p.type === 'PERIOD');

    const currentIndex = COLLEGE_PERIODS.findIndex((p) => p.id === currentPeriodId);
    if (currentIndex === -1) return [];

    return COLLEGE_PERIODS.slice(currentIndex + 1).filter((p) => p.type === 'PERIOD');
  },

  /**
   * Checks whether the 15-minute grace period has expired for the given period slot.
   */
  isGracePeriodExpired(startTime: string): boolean {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const periodStartMinutes = timeToMinutes(startTime);
    return currentMinutes > periodStartMinutes + 15;
  },
};
