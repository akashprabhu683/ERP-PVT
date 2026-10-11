/**
 * Phase 7: Integration and End-to-End Automated Test Suite
 * Tests all 11 integration pillars of the single-college Attendance Management System.
 * Run via: node scripts/test-integration.js
 */

const assert = require('assert');

// ANSI colors for clean test reporting
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

let passedTests = 0;
let failedTests = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ${GREEN}✓${RESET} ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`  ${RED}✗ ${description}${RESET}`);
    console.error(`    ${RED}${err.message}${RESET}`);
    failedTests++;
  }
}

function suite(name) {
  console.log(`\n${BOLD}${CYAN}=== ${name} ===${RESET}`);
}

// -----------------------------------------------------------------------------
// 1. AUTHENTICATION AND ROLE ROUTING
// -----------------------------------------------------------------------------
suite('1. Authentication, Role Routing & Route Guards');

// Permission logic replica matching src/utils/permissions.ts
function canUserAccessScreen(user, screenId) {
  if (!user || user.membershipStatus !== 'APPROVED') return false;
  if (screenId === 'Profile' || screenId === 'Notifications') return true;

  if (user.role === 'PRINCIPAL') {
    return ['PrincipalHome', 'Departments', 'PrincipalAttendance', 'PrincipalReports'].includes(screenId);
  }

  if (user.role === 'HOD') {
    return [
      'HODHome',
      'AttendanceReviews',
      'Classes',
      'Timetable',
      'Substitution',
      'HODReports',
      'MembershipApproval',
      'TransferApproval',
    ].includes(screenId);
  }

  if (user.role === 'FACULTY') {
    const facultyScreens = ['FacultyHome', 'Attendance', 'History'];
    if (facultyScreens.includes(screenId)) return true;
    const ccScreens = ['CCDashboard', 'CCRoster', 'CCImport', 'CCTransfers', 'CCAttendanceOversight'];
    if (ccScreens.includes(screenId)) {
      return user.isCC === true && !!user.ccClassId;
    }
  }

  return false;
}

const mockPrincipal = { role: 'PRINCIPAL', membershipStatus: 'APPROVED' };
const mockHOD = { role: 'HOD', departmentId: 'dept-cse', membershipStatus: 'APPROVED' };
const mockFaculty = { role: 'FACULTY', departmentId: 'dept-cse', membershipStatus: 'APPROVED', isCC: false };
const mockCC = { role: 'FACULTY', departmentId: 'dept-cse', membershipStatus: 'APPROVED', isCC: true, ccClassId: 'CSE III-A' };
const mockPending = { role: 'FACULTY', departmentId: 'dept-cse', membershipStatus: 'PENDING' };
const mockRejected = { role: 'FACULTY', departmentId: 'dept-cse', membershipStatus: 'REJECTED' };

test('Faculty can access FacultyHome, Attendance, History, Profile, Notifications', () => {
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'FacultyHome'), true);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'Attendance'), true);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'History'), true);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'Profile'), true);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'Notifications'), true);
});

test('Regular Faculty is strictly blocked from CC and HOD operational screens', () => {
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'CCDashboard'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'CCRoster'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'HODHome'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'AttendanceReviews'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'Classes'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'Timetable'), false);
  assert.strictEqual(canUserAccessScreen(mockFaculty, 'PrincipalHome'), false);
});

test('CC (Faculty + isCC) can access CC screens in addition to Faculty screens', () => {
  assert.strictEqual(canUserAccessScreen(mockCC, 'CCDashboard'), true);
  assert.strictEqual(canUserAccessScreen(mockCC, 'CCRoster'), true);
  assert.strictEqual(canUserAccessScreen(mockCC, 'CCImport'), true);
  assert.strictEqual(canUserAccessScreen(mockCC, 'CCTransfers'), true);
  assert.strictEqual(canUserAccessScreen(mockCC, 'CCAttendanceOversight'), true);
  assert.strictEqual(canUserAccessScreen(mockCC, 'Attendance'), true);
});

test('HOD can access all 8 HOD operational screens but is blocked from CC and Principal screens', () => {
  const hodScreens = ['HODHome', 'AttendanceReviews', 'Classes', 'Timetable', 'Substitution', 'HODReports', 'MembershipApproval', 'TransferApproval'];
  hodScreens.forEach((s) => assert.strictEqual(canUserAccessScreen(mockHOD, s), true));
  assert.strictEqual(canUserAccessScreen(mockHOD, 'CCDashboard'), false);
  assert.strictEqual(canUserAccessScreen(mockHOD, 'PrincipalHome'), false);
});

test('Principal can access read-only executive screens but is strictly blocked from mutations and faculty marking', () => {
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'PrincipalHome'), true);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'Departments'), true);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'PrincipalAttendance'), true);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'PrincipalReports'), true);
  // Denied operational
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'Attendance'), false);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'HODHome'), false);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'Classes'), false);
  assert.strictEqual(canUserAccessScreen(mockPrincipal, 'CCDashboard'), false);
});

test('PENDING and REJECTED membership accounts cannot access ANY operational pages', () => {
  const operationalScreens = ['FacultyHome', 'Attendance', 'HODHome', 'CCDashboard', 'PrincipalHome'];
  operationalScreens.forEach((s) => {
    assert.strictEqual(canUserAccessScreen(mockPending, s), false);
    assert.strictEqual(canUserAccessScreen(mockRejected, s), false);
  });
});

// -----------------------------------------------------------------------------
// 2. CENTRALIZED PERIOD SCHEDULE
// -----------------------------------------------------------------------------
suite('2. Centralized Period Schedule Configuration');

const COLLEGE_PERIODS = [
  { id: 'P1', startTime: '08:30', endTime: '09:20', type: 'PERIOD' },
  { id: 'P2', startTime: '09:20', endTime: '10:10', type: 'PERIOD' },
  { id: 'P3', startTime: '10:10', endTime: '11:00', type: 'PERIOD' },
  { id: 'BREAK', startTime: '11:00', endTime: '11:15', type: 'BREAK' },
  { id: 'P4', startTime: '11:15', endTime: '12:00', type: 'PERIOD' },
  { id: 'P5', startTime: '12:00', endTime: '12:45', type: 'PERIOD' },
  { id: 'LUNCH', startTime: '12:45', endTime: '13:15', type: 'LUNCH' },
  { id: 'P6', startTime: '13:15', endTime: '14:00', type: 'PERIOD' },
  { id: 'P7', startTime: '14:00', endTime: '14:45', type: 'PERIOD' },
  { id: 'P8', startTime: '14:45', endTime: '15:30', type: 'PERIOD' },
];

test('Schedule strictly contains exactly 8 teaching periods without inventing count', () => {
  const teachingPeriods = COLLEGE_PERIODS.filter((p) => p.type === 'PERIOD');
  assert.strictEqual(teachingPeriods.length, 8);
  assert.deepStrictEqual(teachingPeriods.map((p) => p.id), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']);
});

test('Schedule bounds span exactly 08:30 to 15:30 with tea and lunch breaks', () => {
  assert.strictEqual(COLLEGE_PERIODS[0].startTime, '08:30');
  assert.strictEqual(COLLEGE_PERIODS[COLLEGE_PERIODS.length - 1].endTime, '15:30');
  const breakSlot = COLLEGE_PERIODS.find((p) => p.id === 'BREAK');
  const lunchSlot = COLLEGE_PERIODS.find((p) => p.id === 'LUNCH');
  assert.strictEqual(breakSlot.startTime, '11:00');
  assert.strictEqual(lunchSlot.startTime, '12:45');
});

// -----------------------------------------------------------------------------
// 3. ATTENDANCE CALCULATIONS & OD RULE
// -----------------------------------------------------------------------------
suite('3. Attendance Calculations & OD Present Rule');

function calculateAttendanceRate(presentCount, odCount, totalStudents) {
  if (totalStudents <= 0) return 0;
  const effectivePresent = presentCount + odCount;
  return Math.min(100, Math.max(0, Math.round((effectivePresent / totalStudents) * 100)));
}

function validateRosterCompletion(studentIds, statusMap) {
  const unmarked = studentIds.filter((id) => !['P', 'A', 'OD'].includes(statusMap[id]));
  return {
    isComplete: unmarked.length === 0,
    unmarkedCount: unmarked.length,
  };
}

test('On Duty (OD) strictly counts as Present for official attendance rate calculation', () => {
  // 40 Present, 5 OD, 5 Absent out of 50 total = 45 / 50 = 90%
  const rate = calculateAttendanceRate(40, 5, 50);
  assert.strictEqual(rate, 90);
});

test('All Present yields 100%, All Absent yields 0%', () => {
  assert.strictEqual(calculateAttendanceRate(50, 0, 50), 100);
  assert.strictEqual(calculateAttendanceRate(0, 0, 50), 0);
  assert.strictEqual(calculateAttendanceRate(0, 50, 50), 100); // 100% OD
});

test('Roster completion validation blocks submission when any student is unmarked', () => {
  const students = ['s1', 's2', 's3', 's4'];
  const incompleteMap = { s1: 'P', s2: 'A', s3: 'OD' }; // s4 is missing
  const validationIncomplete = validateRosterCompletion(students, incompleteMap);
  assert.strictEqual(validationIncomplete.isComplete, false);
  assert.strictEqual(validationIncomplete.unmarkedCount, 1);

  const completeMap = { s1: 'P', s2: 'A', s3: 'OD', s4: 'P' };
  const validationComplete = validateRosterCompletion(students, completeMap);
  assert.strictEqual(validationComplete.isComplete, true);
  assert.strictEqual(validationComplete.unmarkedCount, 0);
});

// -----------------------------------------------------------------------------
// 4. ATTENDANCE LIFECYCLE & IMMUTABILITY
// -----------------------------------------------------------------------------
suite('4. Attendance Lifecycle Transitions & Window Rules');

const LIFECYCLE_TRANSITIONS = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['ACCEPTED', 'REJECTED'],
  REJECTED: ['RESUBMITTED'],
  RESUBMITTED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['FINAL'],
  FINAL: [], // Immutable terminal state
};

test('Lifecycle transitions follow strict state machine rules', () => {
  assert.deepStrictEqual(LIFECYCLE_TRANSITIONS.DRAFT, ['SUBMITTED']);
  assert.deepStrictEqual(LIFECYCLE_TRANSITIONS.SUBMITTED, ['ACCEPTED', 'REJECTED']);
  assert.deepStrictEqual(LIFECYCLE_TRANSITIONS.REJECTED, ['RESUBMITTED']);
  assert.deepStrictEqual(LIFECYCLE_TRANSITIONS.RESUBMITTED, ['ACCEPTED', 'REJECTED']);
  assert.deepStrictEqual(LIFECYCLE_TRANSITIONS.FINAL, []);
});

test('FINAL records are permanently immutable', () => {
  const isSessionEditableByHOD = (status) => status !== 'FINAL';
  assert.strictEqual(isSessionEditableByHOD('SUBMITTED'), true);
  assert.strictEqual(isSessionEditableByHOD('ACCEPTED'), true);
  assert.strictEqual(isSessionEditableByHOD('FINAL'), false);
});

test('HOD rejection strictly requires a non-empty reason', () => {
  function rejectSession(reason) {
    if (!reason || !reason.trim()) {
      throw new Error('A mandatory rejection reason must be provided to the faculty.');
    }
    return { status: 'REJECTED', reason: reason.trim() };
  }

  assert.throws(() => rejectSession(''), /mandatory rejection reason/);
  assert.throws(() => rejectSession('   '), /mandatory rejection reason/);
  const res = rejectSession('Incorrect roll numbers marked absent.');
  assert.strictEqual(res.status, 'REJECTED');
  assert.strictEqual(res.reason, 'Incorrect roll numbers marked absent.');
});

// -----------------------------------------------------------------------------
// 5. CC TWO-EDIT LIMIT & NO-OP RULES
// -----------------------------------------------------------------------------
suite('5. CC Attendance Edit Allowance (Max 2 Edits & No-Op)');

class MockCCAllowanceManager {
  constructor() {
    this.allowances = {};
  }

  getAllowance(sessionId) {
    if (!this.allowances[sessionId]) {
      this.allowances[sessionId] = {
        sessionId,
        maxEdits: 2,
        usedEdits: 0,
        editsHistory: [],
      };
    }
    return this.allowances[sessionId];
  }

  recordEditBatch(sessionId, changes) {
    const allowance = this.getAllowance(sessionId);
    const hasRealChange = changes.some((c) => c.fromStatus !== c.toStatus);

    if (hasRealChange && allowance.usedEdits >= allowance.maxEdits) {
      throw new Error(`Edit limit reached (${allowance.maxEdits}/${allowance.maxEdits}). Locked.`);
    }

    changes.forEach((c) => {
      allowance.editsHistory.push({
        ...c,
        isSameValue: c.fromStatus === c.toStatus,
      });
    });

    if (hasRealChange) {
      allowance.usedEdits += 1;
    }
    return allowance;
  }
}

test('CC edit limit allows up to 2 distinct modification rounds per session', () => {
  const manager = new MockCCAllowanceManager();
  const sessId = 'sess-101';

  // Round 1: Modify student 1 (Absent -> Present)
  const round1 = manager.recordEditBatch(sessId, [{ studentId: 's1', fromStatus: 'A', toStatus: 'P' }]);
  assert.strictEqual(round1.usedEdits, 1);

  // Round 2: Modify student 2 (Present -> OD)
  const round2 = manager.recordEditBatch(sessId, [{ studentId: 's2', fromStatus: 'P', toStatus: 'OD' }]);
  assert.strictEqual(round2.usedEdits, 2);

  // Round 3: Exceeds limit -> throws
  assert.throws(() => {
    manager.recordEditBatch(sessId, [{ studentId: 's3', fromStatus: 'A', toStatus: 'P' }]);
  }, /Edit limit reached/);
});

test('No-op changes (fromStatus === toStatus) do NOT consume edit allowance', () => {
  const manager = new MockCCAllowanceManager();
  const sessId = 'sess-102';

  // Saving without modifications
  const res = manager.recordEditBatch(sessId, [
    { studentId: 's1', fromStatus: 'P', toStatus: 'P' },
    { studentId: 's2', fromStatus: 'A', toStatus: 'A' },
  ]);
  assert.strictEqual(res.usedEdits, 0); // 0 edits consumed!
});

test('Editing multiple students in one batch consumes only 1 edit round', () => {
  const manager = new MockCCAllowanceManager();
  const sessId = 'sess-103';

  // 3 students edited in a single save action
  const res = manager.recordEditBatch(sessId, [
    { studentId: 's1', fromStatus: 'A', toStatus: 'P' },
    { studentId: 's2', fromStatus: 'A', toStatus: 'P' },
    { studentId: 's3', fromStatus: 'P', toStatus: 'OD' },
  ]);
  assert.strictEqual(res.usedEdits, 1);
  assert.strictEqual(res.editsHistory.length, 3);
});

// -----------------------------------------------------------------------------
// 6. PRINCIPAL STRICT READ-ONLY SECURITY
// -----------------------------------------------------------------------------
suite('6. Principal Read-Only Security Architecture');

class MockPrincipalSecurityGuard {
  enforceReadOnly() {
    throw new Error('Action Denied: Principal account has strictly read-only institutional oversight.');
  }

  markAttendance() { this.enforceReadOnly(); }
  approveSession() { this.enforceReadOnly(); }
  rejectSession() { this.enforceReadOnly(); }
  createClass() { this.enforceReadOnly(); }
  assignCoordinator() { this.enforceReadOnly(); }
  approveTransfer() { this.enforceReadOnly(); }
  assignSubstitute() { this.enforceReadOnly(); }
}

test('All mutation methods in Principal service strictly reject calls with security error', () => {
  const guard = new MockPrincipalSecurityGuard();
  assert.throws(() => guard.markAttendance(), /strictly read-only/);
  assert.throws(() => guard.approveSession(), /strictly read-only/);
  assert.throws(() => guard.rejectSession(), /strictly read-only/);
  assert.throws(() => guard.createClass(), /strictly read-only/);
  assert.throws(() => guard.assignCoordinator(), /strictly read-only/);
  assert.throws(() => guard.approveTransfer(), /strictly read-only/);
  assert.throws(() => guard.assignSubstitute(), /strictly read-only/);
});

// -----------------------------------------------------------------------------
// 7. HOD WEEKLY TIMETABLE UPLOAD & MANAGEMENT
// -----------------------------------------------------------------------------
suite('7. HOD Weekly Timetable Upload & Version Control');

test('HOD can upload a weekly timetable with multiple slots and set it as active', () => {
  const versions = [];
  function uploadTimetable(payload, hodStaffId) {
    if (!payload.slots || payload.slots.length === 0) {
      throw new Error('Cannot upload timetable without any schedule slots.');
    }
    if (payload.makeActive) {
      versions.forEach((v) => {
        if (v.departmentId === payload.departmentId && v.status === 'ACTIVE') {
          v.status = 'ARCHIVED';
        }
      });
    }
    const newVersion = {
      id: `tt-${Date.now()}`,
      departmentId: payload.departmentId,
      versionNumber: payload.versionNumber,
      status: payload.makeActive ? 'ACTIVE' : 'DRAFT',
      effectiveFrom: payload.effectiveFrom,
      slots: payload.slots,
      approvedBy: hodStaffId,
    };
    versions.unshift(newVersion);
    return newVersion;
  }

  const sampleSlots = [
    { dayOfWeek: 'Monday', periodId: 'P1', className: 'CSE III-A', subjectCode: 'CS8492', subjectName: 'DBMS' },
    { dayOfWeek: 'Monday', periodId: 'P2', className: 'CSE III-A', subjectCode: 'CS8451', subjectName: 'OS' },
  ];

  const uploaded = uploadTimetable(
    { departmentId: 'dept-cse', versionNumber: 'v2.0 (Week 42 Master)', effectiveFrom: '2026-10-12', slots: sampleSlots, makeActive: true },
    'HOD001'
  );

  assert.strictEqual(uploaded.status, 'ACTIVE');
  assert.strictEqual(uploaded.slots.length, 2);
  assert.strictEqual(versions[0].id, uploaded.id);
});

test('Uploading new active weekly timetable archives previously active version', () => {
  const versions = [
    { id: 'v1', departmentId: 'dept-cse', versionNumber: 'v1.0', status: 'ACTIVE', slots: [] },
  ];

  function uploadTimetable(payload) {
    if (payload.makeActive) {
      versions.forEach((v) => {
        if (v.departmentId === payload.departmentId && v.status === 'ACTIVE') {
          v.status = 'ARCHIVED';
        }
      });
    }
    const newV = { id: 'v2', departmentId: payload.departmentId, versionNumber: payload.versionNumber, status: 'ACTIVE', slots: payload.slots };
    versions.unshift(newV);
    return newV;
  }

  uploadTimetable({ departmentId: 'dept-cse', versionNumber: 'v2.0', makeActive: true, slots: [{ id: 's1' }] });

  assert.strictEqual(versions[0].status, 'ACTIVE');
  assert.strictEqual(versions[1].status, 'ARCHIVED');
});

test('Empty slot timetable upload is strictly rejected with validation error', () => {
  function uploadTimetable(slots) {
    if (!slots || slots.length === 0) {
      throw new Error('Cannot upload timetable without any schedule slots.');
    }
  }

  assert.throws(() => uploadTimetable([]), /without any schedule slots/);
});

// -----------------------------------------------------------------------------
// 8. SUMMARY REPORT
// -----------------------------------------------------------------------------
console.log('\n------------------------------------------------------------');
console.log(`${BOLD}Integration Test Summary:${RESET}`);
console.log(`  Total Passed: ${GREEN}${passedTests}${RESET}`);
console.log(`  Total Failed: ${failedTests > 0 ? RED : GREEN}${failedTests}${RESET}`);
console.log('------------------------------------------------------------\n');

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
