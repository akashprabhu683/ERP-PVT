/**
 * =============================================================================
 * CENTRALIZED DATE & TIME MODULE (TRUTH & INTEGRITY)
 * =============================================================================
 * Authoritative timezone: Asia/Kolkata (IST = UTC+05:30)
 *
 * All dates, day orders, formatting, timestamps, greetings, and "today" calculations
 * throughout the entire application MUST go through this module.
 * No file may call `new Date()` directly for display or for building "today" ranges.
 *
 * Features:
 * 1. Authoritative Asia/Kolkata timezone via Intl.DateTimeFormat
 * 2. Automatic Server Time synchronization via HTTP Date header or /api/health
 * 3. Dynamic useNow() hook with:
 *    - 1-minute updates
 *    - Exact IST midnight trigger (instant rollover on day change)
 *    - AppState foreground / Web document visibilitychange triggers
 * =============================================================================
 */

import { useState, useEffect } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

export const TIMEZONE_IST = 'Asia/Kolkata';

// In-memory server time offset (serverTimestamp - localDeviceTimestamp)
let serverOffsetMs = 0;
let hasSyncedWithServer = false;

// Listeners for offset changes
const offsetListeners = new Set<() => void>();

/**
 * Synchronize device clock with authoritative server time.
 * Accepts a server ISO string, Date object, millisecond timestamp, or HTTP Date header.
 */
export function syncServerTime(serverTimestamp: string | number | Date | null | undefined): void {
  if (!serverTimestamp) return;

  try {
    const serverTimeMs =
      typeof serverTimestamp === 'number'
        ? serverTimestamp
        : serverTimestamp instanceof Date
        ? serverTimestamp.getTime()
        : Date.parse(serverTimestamp);

    if (isNaN(serverTimeMs)) return;

    const localNow = Date.now();
    serverOffsetMs = serverTimeMs - localNow;
    hasSyncedWithServer = true;

    // Notify all active hooks of server clock synchronization
    offsetListeners.forEach((listener) => listener());
  } catch {
    // Ignore invalid timestamps
  }
}

/**
 * Check whether server time has been synchronized at least once.
 */
export function isServerTimeSynced(): boolean {
  return hasSyncedWithServer;
}

/**
 * Returns current server offset in milliseconds.
 */
export function getServerOffsetMs(): number {
  return serverOffsetMs;
}

/**
 * For testing purposes: manually reset or override the server offset.
 */
export function setTestServerOffsetMs(offsetMs: number): void {
  serverOffsetMs = offsetMs;
  hasSyncedWithServer = true;
  offsetListeners.forEach((listener) => listener());
}

/**
 * Get authoritative "now" Date object adjusted by server offset.
 */
export function getNow(): Date {
  return new Date(Date.now() + serverOffsetMs);
}

// ── Cache Formatters for High Performance ────────────────────────────────────
const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE_IST,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istWeekdayDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  weekday: 'long',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const istShortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const istShortWeekdayDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  weekday: 'short',
  day: '2-digit',
});

const istWeekdayFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  weekday: 'long',
});

const istTime12Formatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h12',
});

const istTime24Formatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const istHourFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE_IST,
  hour: 'numeric',
  hourCycle: 'h23',
});

/**
 * Returns today's date string in YYYY-MM-DD format strictly in Asia/Kolkata timezone.
 */
export function getTodayIST(referenceDate?: Date | string | number): string {
  const target = referenceDate ? toDate(referenceDate) : getNow();
  return istDateFormatter.format(target);
}

/**
 * Returns yesterday's date string in YYYY-MM-DD format strictly in Asia/Kolkata timezone.
 */
export function getYesterdayIST(referenceDate?: Date | string | number): string {
  const target = referenceDate ? toDate(referenceDate) : getNow();
  const yesterday = new Date(target.getTime() - 24 * 60 * 60 * 1000);
  return istDateFormatter.format(yesterday);
}

/**
 * Formats a date as "Sunday, 18 Oct 2026" in Asia/Kolkata.
 */
export function formatWeekdayDateIST(date?: Date | string | number): string {
  const target = date ? toDate(date) : getNow();
  return istWeekdayDateFormatter.format(target);
}

/**
 * Formats a date as "18 Oct 2026" in Asia/Kolkata.
 */
export function formatDateIST(date?: Date | string | number): string {
  const target = date ? toDate(date) : getNow();
  return istShortDateFormatter.format(target);
}

/**
 * Formats a date as "Sun 18" in Asia/Kolkata.
 */
export function formatWeekdayShortDateIST(date?: Date | string | number): string {
  const target = date ? toDate(date) : getNow();
  return istShortWeekdayDateFormatter.format(target);
}

/**
 * Returns the weekday name (e.g. "Sunday", "Monday") in Asia/Kolkata.
 */
export function getWeekdayIST(date?: Date | string | number): string {
  const target = date ? toDate(date) : getNow();
  return istWeekdayFormatter.format(target);
}

/**
 * Formats time as "09:30 AM" or "09:30" (24h) in Asia/Kolkata.
 */
export function formatTimeIST(date?: Date | string | number, is24h: boolean = false): string {
  const target = date ? toDate(date) : getNow();
  return is24h ? istTime24Formatter.format(target) : istTime12Formatter.format(target);
}

/**
 * Formats date and time as "Sunday, 18 Oct 2026, 09:30 AM" in Asia/Kolkata.
 */
export function formatDateTimeIST(date?: Date | string | number, is24h: boolean = false): string {
  const target = date ? toDate(date) : getNow();
  return `${formatWeekdayDateIST(target)}, ${formatTimeIST(target, is24h)}`;
}

/**
 * Generates institutional time-of-day greeting based on Asia/Kolkata hour.
 * Morning: 00:00 - 11:59
 * Afternoon: 12:00 - 16:59
 * Evening: 17:00 - 23:59
 */
export function getGreetingIST(date?: Date | string | number): string {
  const target = date ? toDate(date) : getNow();
  const hour = parseInt(istHourFormatter.format(target), 10);
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  return 'Good evening.';
}

/**
 * Helper to check whether two dates fall on the same calendar day in Asia/Kolkata.
 */
export function isSameDayIST(dateA: Date | string | number, dateB: Date | string | number): boolean {
  return getTodayIST(dateA) === getTodayIST(dateB);
}

/**
 * Helper to check whether a date is "today" in Asia/Kolkata.
 */
export function isTodayIST(date: Date | string | number): boolean {
  return getTodayIST(date) === getTodayIST();
}

/**
 * Calculate milliseconds remaining until the next midnight in Asia/Kolkata.
 */
export function getMsUntilNextMidnightIST(nowDate?: Date): number {
  const now = nowDate || getNow();
  const todayStr = getTodayIST(now);
  const [yearStr, monthStr, dayStr] = todayStr.split('-');
  const y = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const d = parseInt(dayStr, 10);

  // Midnight in IST is UTC 18:30 of the previous day (or 00:00:00+05:30)
  // Tomorrow midnight IST in UTC timestamp:
  const tomorrowMidnightIST = new Date(Date.UTC(y, m - 1, d + 1, -5, -30, 0, 0));
  const diff = tomorrowMidnightIST.getTime() - now.getTime();
  return Math.max(1000, diff); // Minimum 1 second
}

/**
 * Safe conversion of various date inputs into a Date object.
 */
function toDate(input: Date | string | number): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  if (typeof input === 'string') {
    // If format is YYYY-MM-DD, parse as noon UTC to avoid date shifting
    if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
      const [y, m, d] = input.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d, 6, 30, 0, 0)); // 12:00 PM IST
    }
    const parsed = new Date(input);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return getNow();
}

// ── REACT HOOK: useNow() ─────────────────────────────────────────────────────

export interface NowInfo {
  now: Date;
  todayDateStr: string;
  weekday: string;
  formattedDate: string;
  formattedTime: string;
  greeting: string;
}

function computeNowInfo(): NowInfo {
  const now = getNow();
  return {
    now,
    todayDateStr: getTodayIST(now),
    weekday: getWeekdayIST(now),
    formattedDate: formatWeekdayDateIST(now),
    formattedTime: formatTimeIST(now),
    greeting: getGreetingIST(now),
  };
}

/**
 * Authoritative React hook that tracks the current time in Asia/Kolkata.
 * Automatically updates:
 * 1. Every 60 seconds (1 minute clock tick)
 * 2. Exactly at the next IST midnight (immediate day rollover)
 * 3. When app returns to foreground or browser tab becomes visible
 * 4. When server time synchronization offset changes
 */
export function useNow(): NowInfo {
  const [nowInfo, setNowInfo] = useState<NowInfo>(computeNowInfo);

  useEffect(() => {
    let midnightTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let minuteIntervalId: ReturnType<typeof setInterval> | null = null;

    const refresh = () => {
      setNowInfo(computeNowInfo());
      scheduleNextMidnight();
    };

    // Schedule midnight timer
    const scheduleNextMidnight = () => {
      if (midnightTimeoutId) clearTimeout(midnightTimeoutId);
      const ms = getMsUntilNextMidnightIST(getNow());
      midnightTimeoutId = setTimeout(() => {
        refresh();
      }, ms + 50); // slight buffer past midnight
    };

    // 1-minute interval ticker
    minuteIntervalId = setInterval(() => {
      setNowInfo(computeNowInfo());
    }, 60000);

    // Initial midnight schedule
    scheduleNextMidnight();

    // Listen for server offset changes
    const onOffsetChanged = () => {
      refresh();
    };
    offsetListeners.add(onOffsetChanged);

    // AppState listener for mobile foreground resume
    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        refresh();
      }
    });

    // Browser tab visibilitychange listener for web
    let visibilityHandler: (() => void) | null = null;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      visibilityHandler = () => {
        if (document.visibilityState === 'visible') {
          refresh();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);
    }

    return () => {
      if (minuteIntervalId) clearInterval(minuteIntervalId);
      if (midnightTimeoutId) clearTimeout(midnightTimeoutId);
      offsetListeners.delete(onOffsetChanged);
      appStateSub.remove();
      if (visibilityHandler && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
    };
  }, []);

  return nowInfo;
}
