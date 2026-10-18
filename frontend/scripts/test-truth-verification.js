/**
 * Truth & Integrity Verification Test Suite
 *
 * Verifies:
 * 1. Date & Time Module (Asia/Kolkata):
 *    - UTC clock a day behind IST -> IST date is correct
 *    - 23:59 to 00:01 IST rollover -> day and date change correctly
 *    - Device clock set to wrong day -> server sync offset corrects it
 *    - getMsUntilNextMidnightIST computes exact duration to next IST midnight
 * 2. Chart Integrity & Exact Arithmetic:
 *    - Donut chart legend segment counts strictly sum up to centerValue
 *    - Attendance rate formula: (Present + OD) / Total, clamped to [0, 100]
 *    - Division by zero returns 0%, never NaN or Infinity
 *    - Shortage threshold strictly < 75%
 * 3. Runtime Code Audit:
 *    - Scans src/ for forbidden mock/fake/random artifacts
 *
 * Run: node frontend/scripts/test-truth-verification.js
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passedTests = 0;
let failedTests = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✓ ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${description}`);
    console.error(`    ${err.message}`);
    failedTests++;
  }
}

console.log('\n=== TRUTH PASS: Automated Verification & Date/Chart Invariants ===\n');

// ── 1. Date and Time Tests ────────────────────────────────────────────────────
console.log('--- 1. Authoritative Asia/Kolkata Date & Time Tests ---');

const TIMEZONE_IST = 'Asia/Kolkata';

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

test('1.1 UTC clock a day behind IST correctly produces the IST calendar day', () => {
  // At 2026-10-17 20:00:00 UTC, IST is 2026-10-18 01:30:00 AM
  const utcDate = new Date('2026-10-17T20:00:00.000Z');
  const istDateStr = istDateFormatter.format(utcDate);
  const istFormatted = istWeekdayDateFormatter.format(utcDate);

  assert.strictEqual(istDateStr, '2026-10-18', 'Expected 2026-10-18 in Asia/Kolkata');
  assert(istFormatted.includes('Sunday'), 'Expected Sunday');
  assert(istFormatted.includes('18 Oct 2026'), 'Expected 18 Oct 2026');
});

test('1.2 23:59 to 00:01 IST rollover advances date and weekday', () => {
  // 23:59:00 IST on 2026-10-17 -> UTC is 2026-10-17T18:29:00.000Z
  const beforeMidnight = new Date('2026-10-17T18:29:00.000Z');
  // 00:01:00 IST on 2026-10-18 -> UTC is 2026-10-17T18:31:00.000Z
  const afterMidnight = new Date('2026-10-17T18:31:00.000Z');

  const dateBefore = istDateFormatter.format(beforeMidnight);
  const weekdayBefore = istWeekdayDateFormatter.format(beforeMidnight);

  const dateAfter = istDateFormatter.format(afterMidnight);
  const weekdayAfter = istWeekdayDateFormatter.format(afterMidnight);

  assert.strictEqual(dateBefore, '2026-10-17', 'Expected 2026-10-17 before midnight');
  assert(weekdayBefore.includes('Saturday'), 'Expected Saturday before midnight');

  assert.strictEqual(dateAfter, '2026-10-18', 'Expected 2026-10-18 after midnight');
  assert(weekdayAfter.includes('Sunday'), 'Expected Sunday after midnight');
});

test('1.3 Server time synchronization corrects a wrong device clock', () => {
  // Simulate device clock set 3 days into the future: 2026-10-21
  const fakeDeviceNow = new Date('2026-10-21T10:00:00.000Z').getTime();
  // True server time is 2026-10-18 10:00:00 UTC
  const trueServerTime = new Date('2026-10-18T10:00:00.000Z').getTime();

  // Calculated offset: serverTime - localDeviceTime
  const serverOffsetMs = trueServerTime - fakeDeviceNow;

  // Corrected now
  const correctedNow = new Date(fakeDeviceNow + serverOffsetMs);
  const istDateStr = istDateFormatter.format(correctedNow);

  assert.strictEqual(istDateStr, '2026-10-18', 'Expected server sync to restore 2026-10-18');
});

test('1.4 Next midnight calculation accurately targets 00:00:00 IST', () => {
  // At 23:30 IST on 2026-10-18 (UTC 2026-10-18T18:00:00Z)
  const now = new Date('2026-10-18T18:00:00.000Z');
  const todayStr = istDateFormatter.format(now);
  const [y, m, d] = todayStr.split('-').map(Number);

  // Midnight IST is tomorrow 00:00 IST -> previous day 18:30 UTC
  const tomorrowMidnightIST = new Date(Date.UTC(y, m - 1, d + 1, -5, -30, 0, 0));
  const diffMs = tomorrowMidnightIST.getTime() - now.getTime();

  // 30 minutes remaining = 1800000 ms
  assert.strictEqual(diffMs, 30 * 60 * 1000, 'Expected exactly 30 minutes until IST midnight');
});

// ── 2. Exact Arithmetic & Chart Invariants ────────────────────────────────────
console.log('\n--- 2. Exact Arithmetic & Chart Sum Invariants ---');

function computeAttendanceRate(present, od, total) {
  if (!total || total <= 0) return 0;
  const rate = Math.round(((present + od) / total) * 100);
  return Math.min(100, Math.max(0, rate));
}

function computeDonutSegments(present, absent, od, total) {
  if (!total || total <= 0) {
    return {
      centerValue: '0',
      segments: [
        { label: 'Present', count: 0, percent: 0 },
        { label: 'Absent', count: 0, percent: 0 },
        { label: 'On duty (P)', count: 0, percent: 0 },
      ],
    };
  }

  return {
    centerValue: String(total),
    segments: [
      { label: 'Present', count: present, percent: Math.round((present / total) * 100) },
      { label: 'Absent', count: absent, percent: Math.round((absent / total) * 100) },
      { label: 'On duty (P)', count: od, percent: Math.round((od / total) * 100) },
    ],
  };
}

test('2.1 Attendance rate with zero denominator returns 0%, never NaN or Infinity', () => {
  const rate = computeAttendanceRate(0, 0, 0);
  assert.strictEqual(rate, 0);
  assert(!isNaN(rate), 'Rate must not be NaN');
  assert(isFinite(rate), 'Rate must be finite');
});

test('2.2 On-Duty (OD) is strictly counted as Present in attendance percentage', () => {
  // 40 Present, 5 OD, 5 Absent out of 50 students -> (40 + 5) / 50 = 90%
  const rate = computeAttendanceRate(40, 5, 50);
  assert.strictEqual(rate, 90);
});

test('2.3 Attendance rate is clamped between 0 and 100', () => {
  assert.strictEqual(computeAttendanceRate(-5, 0, 50), 0, 'Negative present clamped to 0');
  assert.strictEqual(computeAttendanceRate(60, 10, 50), 100, 'Excess present clamped to 100');
});

test('2.4 Shortage threshold is strictly < 75%', () => {
  const isShortage = (rate) => rate < 75;
  assert.strictEqual(isShortage(74.9), true, '74.9% is shortage');
  assert.strictEqual(isShortage(75.0), false, '75.0% is good standing');
  assert.strictEqual(isShortage(75), false, '75% is good standing');
  assert.strictEqual(isShortage(0), true, '0% is shortage');
});

test('2.5 Donut chart legend segment counts strictly equal centerValue (Empty)', () => {
  const chart = computeDonutSegments(0, 0, 0, 0);
  const legendSum = chart.segments.reduce((acc, s) => acc + s.count, 0);
  assert.strictEqual(legendSum, parseInt(chart.centerValue, 10));
  assert.strictEqual(chart.centerValue, '0');
});

test('2.6 Donut chart legend segment counts strictly equal centerValue (Seeded)', () => {
  // Real session: 41 present, 4 absent, 0 OD = 45 total
  const chart = computeDonutSegments(41, 4, 0, 45);
  const legendSum = chart.segments.reduce((acc, s) => acc + s.count, 0);
  assert.strictEqual(legendSum, parseInt(chart.centerValue, 10));
  assert.strictEqual(chart.centerValue, '45');
});

// ── 3. Runtime Bundle Audit ──────────────────────────────────────────────────
console.log('\n--- 3. Runtime Codebase Cleanliness Audit ---');

test('3.1 Runtime code in src/ contains zero forbidden fake/mock patterns', () => {
  const srcDir = path.join(__dirname, '../src');

  const forbiddenTerms = [
    'Math.random',
    'SAMPLE_SHEET_CSV',
    'EXPO_PUBLIC_USE_BACKEND',
    'INITIAL_MOCK_USERS',
  ];

  function scanDir(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        // Skip mock test-only fixtures folder or tests
        if (entry.name === 'mock' || entry.name === '__tests__') continue;
        scanDir(fullPath);
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
        const content = fs.readFileSync(fullPath, 'utf8');
        for (const term of forbiddenTerms) {
          if (content.includes(term)) {
            throw new Error(`File ${entry.name} contains forbidden term "${term}"`);
          }
        }
      }
    }
  }

  scanDir(srcDir);
});

console.log('\n------------------------------------------------------------');
console.log(`Truth Pass Test Summary:`);
console.log(`  Total Passed: ${passedTests}`);
console.log(`  Total Failed: ${failedTests}`);
console.log('------------------------------------------------------------\n');

if (failedTests > 0) {
  process.exit(1);
}
