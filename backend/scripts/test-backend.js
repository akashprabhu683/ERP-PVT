/**
 * =============================================================================
 * BACKEND AUTOMATED TEST SUITE
 * Campus ERP: Attendance Management System — Phase 9
 *
 * Tests Auth, Role Guards, Attendance Lifecycle, CC Edit Limits, HOD Reviews,
 * Membership Approval, Transfers, Substitutions, Idempotency, and Audit Trail.
 *
 * Run: npm run server:test
 * =============================================================================
 */

const http = require('http');

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const BASE_URL = process.env.API_URL || 'http://127.0.0.1:4000';
const API_V1 = `${BASE_URL}/api/v1`;

let passCount = 0;
let failCount = 0;
const failures = [];

// ---------------------------------------------------------------------------
// Test Helpers
// ---------------------------------------------------------------------------
function assert(condition, message) {
  if (condition) {
    passCount++;
    console.log(`  ✓ ${message}`);
  } else {
    failCount++;
    failures.push(message);
    console.log(`  ✗ FAIL: ${message}`);
  }
}

function httpRequest(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path.startsWith('http') ? path : `${BASE_URL}${path}`);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function login(staffId, password = 'Password@123') {
  const res = await httpRequest('POST', '/api/v1/auth/login', { staffId, password });
  if (res.status !== 200 || !res.body?.data?.accessToken) {
    throw new Error(`Login failed for ${staffId}: ${JSON.stringify(res.body)}`);
  }
  return res.body.data.accessToken;
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

// ---------------------------------------------------------------------------
// Test: Health Check
// ---------------------------------------------------------------------------
async function testHealthCheck() {
  console.log('\n=== 1. Health Check ===');
  const res = await httpRequest('GET', '/api/health');
  assert(res.status === 200, 'Health endpoint returns 200');
  assert(res.body?.data?.status === 'healthy', 'Health status is "healthy"');
  assert(typeof res.body?.data?.uptime === 'number', 'Uptime is returned as a number');
}

// ---------------------------------------------------------------------------
// Test: Authentication
// ---------------------------------------------------------------------------
async function testAuthentication() {
  console.log('\n=== 2. Authentication & Token Management ===');

  // Valid login
  const res = await httpRequest('POST', '/api/v1/auth/login', {
    staffId: 'FAC001',
    password: 'Password@123',
  });
  assert(res.status === 200, 'Valid login returns 200');
  assert(res.body?.data?.accessToken, 'Access token is returned');
  assert(res.body?.data?.refreshToken, 'Refresh token is returned');
  assert(res.body?.data?.user?.role === 'FACULTY', 'User role is FACULTY');

  // Invalid password
  const bad = await httpRequest('POST', '/api/v1/auth/login', {
    staffId: 'FAC001',
    password: 'WrongPassword',
  });
  assert(bad.status === 401, 'Invalid password returns 401');
  assert(bad.body?.error?.code === 'INVALID_CREDENTIALS', 'Error code is INVALID_CREDENTIALS');

  // Non-existent user
  const noUser = await httpRequest('POST', '/api/v1/auth/login', {
    staffId: 'GHOST999',
    password: 'Password@123',
  });
  assert(noUser.status === 401, 'Non-existent user returns 401');

  // Missing token
  const noToken = await httpRequest('GET', '/api/v1/auth/me');
  assert(noToken.status === 401, 'Request without token returns 401');
  assert(noToken.body?.error?.code === 'UNAUTHORIZED', 'Error code is UNAUTHORIZED');

  // Valid /me with token
  const token = res.body.data.accessToken;
  const me = await httpRequest('GET', '/api/v1/auth/me', null, authHeader(token));
  assert(me.status === 200, '/me returns 200 with valid token');
  assert(me.body?.data?.user?.staffId === 'FAC001', '/me returns correct staffId');
}

// ---------------------------------------------------------------------------
// Test: Registration
// ---------------------------------------------------------------------------
async function testRegistration() {
  console.log('\n=== 3. Registration & Pending Approval ===');

  const testStaffId = `TEST_${Date.now()}`;
  const res = await httpRequest('POST', '/api/v1/auth/register', {
    staffId: testStaffId,
    fullName: 'Dr. Test Faculty',
    email: `${testStaffId.toLowerCase()}@university.edu`,
    phone: '+91 99999 88888',
    password: 'SecurePass@456',
    role: 'FACULTY',
    departmentId: 'dept-cse',
    designation: 'Assistant Professor',
    qualification: 'Ph.D in Testing',
  });
  assert(res.status === 201, 'Registration returns 201');
  assert(res.body?.data?.user?.membershipStatus === 'PENDING', 'New account starts as PENDING');

  // Duplicate registration
  const dup = await httpRequest('POST', '/api/v1/auth/register', {
    staffId: testStaffId,
    fullName: 'Duplicate',
    email: `dup_${testStaffId.toLowerCase()}@university.edu`,
    phone: '+91 99999 77777',
    password: 'SecurePass@456',
    role: 'FACULTY',
    departmentId: 'dept-cse',
    designation: 'AP',
    qualification: 'M.E.',
  });
  assert(dup.status === 409, 'Duplicate staffId returns 409');
  assert(dup.body?.error?.code === 'STAFF_ID_EXISTS', 'Error code is STAFF_ID_EXISTS');

  // Pending user cannot access operational endpoints
  const pendingToken = await login('PENDING001');
  const blocked = await httpRequest('GET', '/api/v1/departments', null, authHeader(pendingToken));
  assert(blocked.status === 403, 'PENDING account is blocked from operational endpoints');
  assert(
    blocked.body?.error?.code === 'MEMBERSHIP_NOT_APPROVED',
    'Error code is MEMBERSHIP_NOT_APPROVED'
  );
}

// ---------------------------------------------------------------------------
// Test: Role-Based Access Control (RBAC)
// ---------------------------------------------------------------------------
async function testRoleBasedAccess() {
  console.log('\n=== 4. Role-Based Access Control (RBAC) ===');

  const facultyToken = await login('FAC001');
  const ccToken = await login('CC001');
  const hodToken = await login('HOD001');
  const principalToken = await login('ADM001');

  // Faculty can list their own sessions
  const facSessions = await httpRequest(
    'GET',
    '/api/v1/attendance/sessions',
    null,
    authHeader(facultyToken)
  );
  assert(facSessions.status === 200, 'Faculty can access attendance sessions');

  // Faculty CANNOT approve memberships (HOD-only)
  const facApprove = await httpRequest(
    'POST',
    '/api/v1/memberships/user-pending-001/approve',
    {},
    authHeader(facultyToken)
  );
  assert(facApprove.status === 403, 'Faculty cannot approve memberships');

  // HOD can list pending memberships
  const hodPending = await httpRequest(
    'GET',
    '/api/v1/memberships/pending',
    null,
    authHeader(hodToken)
  );
  assert(hodPending.status === 200, 'HOD can access pending memberships');

  // Principal CANNOT execute mutations (read-only governance)
  const prinMutate = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    {
      assignmentId: 'asg-arun-p1',
      periodId: 'P1',
      records: [{ studentId: 's1', status: 'P' }],
    },
    authHeader(principalToken)
  );
  assert(prinMutate.status === 403, 'Principal is blocked from attendance submission (mutations)');
  assert(
    prinMutate.body?.error?.code === 'PRINCIPAL_READ_ONLY_ACCESS',
    'Principal gets PRINCIPAL_READ_ONLY_ACCESS error'
  );

  // Principal CAN read sessions (read-only access)
  const prinRead = await httpRequest(
    'GET',
    '/api/v1/attendance/sessions',
    null,
    authHeader(principalToken)
  );
  assert(prinRead.status === 200, 'Principal can read attendance sessions');

  // Principal CANNOT approve transfers
  const prinTransfer = await httpRequest(
    'POST',
    '/api/v1/transfers/request',
    {
      studentId: 'stud-1',
      fromClassId: 'class-cse-3-a',
      toClassId: 'class-cse-3-b',
      reason: 'test',
    },
    authHeader(principalToken)
  );
  assert(prinTransfer.status === 403, 'Principal cannot submit transfer requests');

  // Principal CANNOT approve memberships
  const prinApprove = await httpRequest(
    'POST',
    '/api/v1/memberships/user-pending-001/approve',
    {},
    authHeader(principalToken)
  );
  assert(prinApprove.status === 403, 'Principal cannot approve memberships');
}

// ---------------------------------------------------------------------------
// Test: Departments & Classes
// ---------------------------------------------------------------------------
async function testDepartmentsAndClasses() {
  console.log('\n=== 5. Departments & Classes (Reference Data) ===');

  const token = await login('FAC001');

  const depts = await httpRequest('GET', '/api/v1/departments', null, authHeader(token));
  assert(depts.status === 200, 'Departments list returns 200');
  assert(depts.body?.data?.departments?.length === 10, 'Exactly 10 departments seeded');

  const classes = await httpRequest('GET', '/api/v1/classes', null, authHeader(token));
  assert(classes.status === 200, 'Classes list returns 200');
  assert(classes.body?.data?.classes?.length === 8, 'Exactly 8 CSE classes seeded');

  const cseDeptClasses = await httpRequest(
    'GET',
    '/api/v1/classes?departmentId=dept-cse',
    null,
    authHeader(token)
  );
  assert(cseDeptClasses.status === 200, 'Filtering classes by departmentId works');
  assert(
    cseDeptClasses.body?.data?.classes?.every((c) => c.departmentId === 'dept-cse'),
    'All returned classes belong to dept-cse'
  );

  // Roster
  const roster = await httpRequest(
    'GET',
    '/api/v1/classes/class-cse-3-a/roster',
    null,
    authHeader(token)
  );
  assert(roster.status === 200, 'Roster query returns 200');
  assert(roster.body?.data?.totalEnrolled === 45, 'CSE III-A roster has 45 students');
}

// ---------------------------------------------------------------------------
// Test: Attendance Submission & Lifecycle
// ---------------------------------------------------------------------------
async function testAttendanceLifecycle() {
  console.log('\n=== 6. Attendance Submission & Academic Lifecycle ===');

  const facultyToken = await login('FAC001');
  const hodToken = await login('HOD001');

  // Get roster for submission
  const roster = await httpRequest(
    'GET',
    '/api/v1/classes/class-cse-3-a/roster',
    null,
    authHeader(facultyToken)
  );
  const students = roster.body.data.students;

  // Build records: 40 Present, 3 Absent, 2 OD
  const records = students.map((s, i) => ({
    studentId: s.id,
    status: i < 40 ? 'P' : i < 43 ? 'A' : 'OD',
  }));

  const clientOperationId = '11111111-1111-1111-1111-111111111111';

  // Submit attendance
  const submitRes = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    {
      assignmentId: 'asg-arun-p1',
      periodId: 'P1',
      records,
      clientOperationId,
    },
    authHeader(facultyToken)
  );
  assert(submitRes.status === 201, 'Attendance submission returns 201');
  assert(submitRes.body?.data?.session?.academicStatus === 'SUBMITTED', 'Session status is SUBMITTED');
  assert(submitRes.body?.data?.attendanceRate === 93, 'Attendance rate calculated correctly: (40+2)/45 = 93%');

  const sessionId = submitRes.body.data.session.id;

  // Idempotency replay — same clientOperationId should return 200 with cached result
  const replayRes = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    {
      assignmentId: 'asg-arun-p1',
      periodId: 'P1',
      records,
      clientOperationId,
    },
    authHeader(facultyToken)
  );
  assert(replayRes.status === 200, 'Idempotent replay returns 200');
  assert(replayRes.body?.data?.idempotentReplay === true, 'Response indicates idempotent replay');

  // Get session detail
  const detail = await httpRequest(
    'GET',
    `/api/v1/attendance/sessions/${sessionId}`,
    null,
    authHeader(facultyToken)
  );
  assert(detail.status === 200, 'Session detail returns 200');
  assert(detail.body?.data?.editAllowance?.usedEdits === 0, 'CC edit allowance starts at 0');
  assert(detail.body?.data?.editAllowance?.maxEdits === 2, 'CC max edits is 2');

  // HOD Accept
  const acceptRes = await httpRequest(
    'POST',
    `/api/v1/reviews/${sessionId}/accept`,
    {},
    authHeader(hodToken)
  );
  assert(acceptRes.status === 200, 'HOD accept returns 200');
  assert(acceptRes.body?.data?.session?.academicStatus === 'ACCEPTED', 'Session is now ACCEPTED');

  // HOD Finalize
  const finalRes = await httpRequest(
    'POST',
    `/api/v1/attendance/sessions/${sessionId}/finalize`,
    {},
    authHeader(hodToken)
  );
  assert(finalRes.status === 200, 'HOD finalize returns 200');
  assert(finalRes.body?.data?.session?.academicStatus === 'FINAL', 'Session is now FINAL (immutable)');

  // FINAL is immutable — CC edit should fail
  const ccToken = await login('CC001');
  const editFinal = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessionId}/cc-edit`,
    {
      edits: [{ studentId: students[0].id, fromStatus: 'P', toStatus: 'A' }],
    },
    authHeader(ccToken)
  );
  assert(editFinal.status === 403, 'CC edit on FINAL session returns 403');
  assert(
    editFinal.body?.error?.code === 'SESSION_FINAL_IMMUTABLE',
    'FINAL immutability enforced with correct error code'
  );
}

// ---------------------------------------------------------------------------
// Test: HOD Rejection & Resubmission Flow
// ---------------------------------------------------------------------------
async function testRejectionResubmission() {
  console.log('\n=== 7. HOD Rejection & Faculty Resubmission ===');

  const facultyToken = await login('FAC001');
  const hodToken = await login('HOD001');

  // Get roster
  const roster = await httpRequest(
    'GET',
    '/api/v1/classes/class-cse-2-a/roster',
    null,
    authHeader(facultyToken)
  );
  const students = roster.body.data.students;
  const records = students.map((s, i) => ({
    studentId: s.id,
    status: i < 35 ? 'P' : 'A',
  }));

  // Submit
  const submit = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    { assignmentId: 'asg-arun-p2', periodId: 'P2', records },
    authHeader(facultyToken)
  );
  assert(submit.status === 201, 'Second session submitted');
  const sessId = submit.body.data.session.id;

  // HOD reject without reason — should fail
  const noReason = await httpRequest(
    'POST',
    `/api/v1/reviews/${sessId}/reject`,
    {},
    authHeader(hodToken)
  );
  assert(noReason.status === 400, 'Rejection without reason returns 400');

  // HOD reject with reason
  const reject = await httpRequest(
    'POST',
    `/api/v1/reviews/${sessId}/reject`,
    { reason: 'Attendance count mismatch with physical verification' },
    authHeader(hodToken)
  );
  assert(reject.status === 200, 'HOD rejection with reason returns 200');
  assert(reject.body?.data?.session?.academicStatus === 'REJECTED', 'Session is REJECTED');

  // Faculty resubmits corrected records
  const corrected = students.map((s, i) => ({
    studentId: s.id,
    status: i < 38 ? 'P' : 'A',
  }));

  const resubmit = await httpRequest(
    'POST',
    `/api/v1/attendance/sessions/${sessId}/resubmit`,
    { records: corrected },
    authHeader(facultyToken)
  );
  assert(resubmit.status === 200, 'Faculty resubmission returns 200');
  assert(
    resubmit.body?.data?.session?.academicStatus === 'RESUBMITTED',
    'Session transitions to RESUBMITTED'
  );

  // HOD re-accept after resubmission
  const reAccept = await httpRequest(
    'POST',
    `/api/v1/reviews/${sessId}/accept`,
    {},
    authHeader(hodToken)
  );
  assert(reAccept.status === 200, 'HOD re-accepts the resubmitted session');
  assert(reAccept.body?.data?.session?.academicStatus === 'ACCEPTED', 'Session back to ACCEPTED');
}

// ---------------------------------------------------------------------------
// Test: CC Edit Allowance (2-Edit Limit, Batch, No-Op)
// ---------------------------------------------------------------------------
async function testCCEditAllowance() {
  console.log('\n=== 8. CC Edit Allowance (2-Edit Limit, Batch, No-Op) ===');

  const facultyToken = await login('FAC001');
  const ccToken = await login('CC001');

  // Submit a fresh session for CC edit testing
  const roster = await httpRequest(
    'GET',
    '/api/v1/classes/class-cse-3-a/roster',
    null,
    authHeader(facultyToken)
  );
  const students = roster.body.data.students;
  const records = students.map((s, i) => ({
    studentId: s.id,
    status: i < 40 ? 'P' : 'A',
  }));

  const submit = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    { assignmentId: 'asg-arun-p1', periodId: 'P3', records },
    authHeader(facultyToken)
  );
  const sessId = submit.body.data.session.id;

  // CC Edit Round 1: Change 2 students (batch = 1 round)
  const edit1 = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessId}/cc-edit`,
    {
      edits: [
        { studentId: students[40].id, fromStatus: 'A', toStatus: 'P' },
        { studentId: students[41].id, fromStatus: 'A', toStatus: 'OD' },
      ],
    },
    authHeader(ccToken)
  );
  assert(edit1.status === 200, 'CC edit round 1 succeeds');
  assert(edit1.body?.data?.usedEdits === 1, 'Multi-student batch consumed only 1 round');
  assert(edit1.body?.data?.remainingEdits === 1, '1 remaining edit');

  // No-op edit (same status) — should NOT consume a round
  const noop = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessId}/cc-edit`,
    {
      edits: [{ studentId: students[0].id, fromStatus: 'P', toStatus: 'P' }],
    },
    authHeader(ccToken)
  );
  assert(noop.status === 200, 'No-op edit returns 200');
  assert(noop.body?.data?.usedEdits === 1, 'No-op does NOT consume an edit round');

  // CC Edit Round 2
  const edit2 = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessId}/cc-edit`,
    {
      edits: [{ studentId: students[42].id, fromStatus: 'A', toStatus: 'P' }],
    },
    authHeader(ccToken)
  );
  assert(edit2.status === 200, 'CC edit round 2 succeeds');
  assert(edit2.body?.data?.usedEdits === 2, '2 edit rounds consumed');
  assert(edit2.body?.data?.remainingEdits === 0, '0 remaining edits');

  // CC Edit Round 3 — should be BLOCKED
  const edit3 = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessId}/cc-edit`,
    {
      edits: [{ studentId: students[43].id, fromStatus: 'A', toStatus: 'P' }],
    },
    authHeader(ccToken)
  );
  assert(edit3.status === 409, 'CC edit round 3 returns 409 (limit exceeded)');
  assert(
    edit3.body?.error?.code === 'CC_EDIT_LIMIT_EXCEEDED',
    'Error code is CC_EDIT_LIMIT_EXCEEDED'
  );
}

// ---------------------------------------------------------------------------
// Test: Roster Completion Validation
// ---------------------------------------------------------------------------
async function testRosterCompletion() {
  console.log('\n=== 9. Roster Completion Validation ===');

  const facultyToken = await login('FAC001');

  // Submit with incomplete records (only 1 student marked)
  const incomplete = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    {
      assignmentId: 'asg-arun-p1',
      periodId: 'P5',
      records: [{ studentId: 'stud-class-cse-3-a-1', status: 'P' }],
    },
    authHeader(facultyToken)
  );
  assert(incomplete.status === 422, 'Incomplete roster returns 422');
  assert(
    incomplete.body?.error?.code === 'UNMARKED_STUDENTS_IN_ROSTER',
    'Error code is UNMARKED_STUDENTS_IN_ROSTER'
  );
  assert(
    incomplete.body?.error?.details?.unmarkedStudentIds?.length > 0,
    'Unmarked student IDs are listed in error details'
  );
}

// ---------------------------------------------------------------------------
// Test: Membership Approval by HOD
// ---------------------------------------------------------------------------
async function testMembershipApproval() {
  console.log('\n=== 10. Membership Approval Workflow ===');

  const hodToken = await login('HOD001');

  // List pending
  const pending = await httpRequest(
    'GET',
    '/api/v1/memberships/pending',
    null,
    authHeader(hodToken)
  );
  assert(pending.status === 200, 'HOD can list pending memberships');
  const pendingCount = pending.body?.data?.pendingMemberships?.length;
  assert(pendingCount >= 1, `At least 1 pending membership exists (found ${pendingCount})`);

  // Approve the pending user
  const approve = await httpRequest(
    'POST',
    '/api/v1/memberships/user-pending-001/approve',
    {},
    authHeader(hodToken)
  );
  assert(approve.status === 200, 'HOD approves pending membership');
  assert(
    approve.body?.data?.user?.membershipStatus === 'APPROVED',
    'Membership status is now APPROVED'
  );
}

// ---------------------------------------------------------------------------
// Test: Section Transfer (CC Request → HOD Approval)
// ---------------------------------------------------------------------------
async function testSectionTransfer() {
  console.log('\n=== 11. Section Transfer Workflow ===');

  const ccToken = await login('CC001');
  const hodToken = await login('HOD001');

  // CC requests transfer
  const req = await httpRequest(
    'POST',
    '/api/v1/transfers/request',
    {
      studentId: 'stud-class-cse-3-a-1',
      fromClassId: 'class-cse-3-a',
      toClassId: 'class-cse-3-b',
      reason: 'Student requested section change for timetable compatibility',
    },
    authHeader(ccToken)
  );
  assert(req.status === 201, 'CC submits transfer request');
  assert(req.body?.data?.transferRequest?.status === 'PENDING', 'Transfer is PENDING');
  const transferId = req.body.data.transferRequest.id;

  // HOD approves
  const approve = await httpRequest(
    'POST',
    `/api/v1/transfers/${transferId}/approve`,
    { effectiveDate: '2026-10-01' },
    authHeader(hodToken)
  );
  assert(approve.status === 200, 'HOD approves transfer');
  assert(approve.body?.data?.transferRequest?.status === 'APPROVED', 'Transfer is APPROVED');
  assert(
    approve.body?.data?.transferRequest?.effectiveDate === '2026-10-01',
    'Effective date is recorded'
  );
}

// ---------------------------------------------------------------------------
// Test: Faculty Substitutions
// ---------------------------------------------------------------------------
async function testSubstitutions() {
  console.log('\n=== 12. Faculty Substitution Management ===');

  const hodToken = await login('HOD001');
  const today = new Date().toISOString().split('T')[0];

  // HOD assigns substitute
  const assign = await httpRequest(
    'POST',
    '/api/v1/substitutions/assign',
    {
      sessionDate: today,
      periodId: 'P6',
      classId: 'class-cse-3-a',
      subjectId: 'subj-cs8492',
      regularFacultyId: 'user-faculty-001',
      substituteFacultyId: 'user-cc-001',
      notes: 'Faculty on medical leave',
    },
    authHeader(hodToken)
  );
  assert(assign.status === 201, 'HOD assigns substitute successfully');
  assert(
    assign.body?.data?.substitution?.coverageStatus === 'ASSIGNED',
    'Substitution coverage is ASSIGNED'
  );

  // List substitutions
  const list = await httpRequest(
    'GET',
    `/api/v1/substitutions?date=${today}`,
    null,
    authHeader(hodToken)
  );
  assert(list.status === 200, 'Substitution list returns 200');
  assert(list.body?.data?.substitutions?.length >= 1, 'At least 1 substitution listed');
}

// ---------------------------------------------------------------------------
// Test: Audit Trail
// ---------------------------------------------------------------------------
async function testAuditTrail() {
  console.log('\n=== 13. Audit Trail ===');

  const hodToken = await login('HOD001');
  const principalToken = await login('ADM001');
  const facultyToken = await login('FAC001');

  // HOD can access audit trail
  const hodAudit = await httpRequest(
    'GET',
    '/api/v1/audit/events?limit=50',
    null,
    authHeader(hodToken)
  );
  assert(hodAudit.status === 200, 'HOD can access audit trail');
  assert(hodAudit.body?.data?.events?.length > 0, 'Audit events exist after operations');

  // Principal can access audit trail (read-only)
  const prinAudit = await httpRequest(
    'GET',
    '/api/v1/audit/events',
    null,
    authHeader(principalToken)
  );
  assert(prinAudit.status === 200, 'Principal can access audit trail');

  // Regular Faculty CANNOT access audit trail
  const facAudit = await httpRequest(
    'GET',
    '/api/v1/audit/events',
    null,
    authHeader(facultyToken)
  );
  assert(facAudit.status === 403, 'Regular Faculty blocked from audit trail');

  // Filter by action
  const filtered = await httpRequest(
    'GET',
    '/api/v1/audit/events?action=SUBMIT_ATTENDANCE',
    null,
    authHeader(hodToken)
  );
  assert(filtered.status === 200, 'Audit filtering by action works');
  assert(
    filtered.body?.data?.events?.every((e) => e.action === 'SUBMIT_ATTENDANCE'),
    'All filtered events match the action'
  );
}

// ---------------------------------------------------------------------------
// Test: HOD Edit (Does NOT Consume CC Allowance)
// ---------------------------------------------------------------------------
async function testHODEditIndependence() {
  console.log('\n=== 14. HOD Edit Independence from CC Allowance ===');

  const facultyToken = await login('FAC001');
  const hodToken = await login('HOD001');
  const ccToken = await login('CC001');

  // Submit a fresh session
  const roster = await httpRequest(
    'GET',
    '/api/v1/classes/class-cse-3-a/roster',
    null,
    authHeader(facultyToken)
  );
  const students = roster.body.data.students;
  const records = students.map((s) => ({ studentId: s.id, status: 'P' }));

  const submit = await httpRequest(
    'POST',
    '/api/v1/attendance/sessions',
    { assignmentId: 'asg-arun-p1', periodId: 'P4', records },
    authHeader(facultyToken)
  );
  const sessId = submit.body.data.session.id;

  // HOD edits the session
    const hodEdit = await httpRequest(
      'PATCH',
      `/api/v1/reviews/${sessId}/edit`,
      {
        edits: [{ studentId: students[0].id, status: 'A' }],
        reason: 'HOD physical verification mismatch',
      },
      { ...authHeader(hodToken), 'x-test-bypass-window': 'true' }
    );
  assert(hodEdit.status === 200, 'HOD edit returns 200');

  // Verify CC allowance is still untouched
  const detail = await httpRequest(
    'GET',
    `/api/v1/attendance/sessions/${sessId}`,
    null,
    authHeader(ccToken)
  );
  assert(
    detail.body?.data?.editAllowance?.usedEdits === 0,
    'HOD edit does NOT consume CC edit allowance'
  );

  // CC can still use their 2 edit rounds
  const ccEdit = await httpRequest(
    'PATCH',
    `/api/v1/attendance/sessions/${sessId}/cc-edit`,
    {
      edits: [{ studentId: students[1].id, fromStatus: 'P', toStatus: 'A' }],
    },
    authHeader(ccToken)
  );
  assert(ccEdit.status === 200, 'CC can still edit after HOD edit');
  assert(ccEdit.body?.data?.usedEdits === 1, 'CC allowance increments independently');
}

// ---------------------------------------------------------------------------
// Test Runner
// ---------------------------------------------------------------------------
async function runAllTests() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Backend Automated Test Suite — Campus ERP v1.0.0        ║');
  console.log(`║  Testing against: ${BASE_URL.padEnd(39)}║`);
  console.log('╚═══════════════════════════════════════════════════════════╝');

  try {
    // Verify server is running
    await httpRequest('GET', '/api/health');

    // Reset server state to default seeds
    await httpRequest('POST', '/api/dev/reset');
  } catch {
    console.error(`\n✗ ERROR: Backend server is not running at ${BASE_URL} or reset failed`);
    console.error('  Please start it first: npm run server:dev\n');
    process.exit(1);
  }

  try {
    await testHealthCheck();
    await testAuthentication();
    await testRegistration();
    await testRoleBasedAccess();
    await testDepartmentsAndClasses();
    await testAttendanceLifecycle();
    await testRejectionResubmission();
    await testCCEditAllowance();
    await testRosterCompletion();
    await testMembershipApproval();
    await testSectionTransfer();
    await testSubstitutions();
    await testAuditTrail();
    await testHODEditIndependence();
  } catch (err) {
    failCount++;
    failures.push(`Unexpected error: ${err.message}`);
    console.error(`\n✗ Unexpected test error: ${err.message}`);
  }

  console.log('\n------------------------------------------------------------');
  console.log(`Backend Test Summary:`);
  console.log(`  Total Passed: ${passCount}`);
  console.log(`  Total Failed: ${failCount}`);
  if (failures.length > 0) {
    console.log('\n  Failed Tests:');
    failures.forEach((f) => console.log(`    ✗ ${f}`));
  }
  console.log('------------------------------------------------------------\n');

  process.exit(failCount > 0 ? 1 : 0);
}

runAllTests();
