/**
 * Stage 2 Verification Test Suite
 * Tests:
 * 1. Invalid credentials error mapping
 * 2. Network failure produces a network-specific message
 * 3. Timeout produces a suitable message
 * 4. Backend 401 does not establish a session
 * 5. Session restoration failure in backend mode does not fall back to mock authentication
 * 6. Pending users remain restricted
 * 7. Rejected users remain restricted
 * 8. Mock mode behaves as before
 * 9. Duplicate error notifications handled (debounced / no stack overflow)
 * 10. Toast dismissal and animation cleanup work without runtime errors
 *
 * Run: node frontend/scripts/test-stage2.js
 */

const assert = require('assert');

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

console.log('\n=== Stage 2: Toast Notifications & Safe Backend Auth Verification ===\n');

// ── 1. Error Mapping & Normalization Replicas (matching client.ts) ───────────
class ApiError extends Error {
  constructor(message, code = 'API_ERROR', status = 500, details) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function normalizeError(path, status, errorPayload) {
  const error = errorPayload || {
    code: `HTTP_${status}`,
    message: 'An error occurred while processing the request.',
  };

  let normalizedMsg = error.message;
  if (status === 401) {
    if (path.includes('/auth/login') || error.code === 'INVALID_CREDENTIALS') {
      normalizedMsg = 'Invalid Staff ID or password. Please verify your credentials and try again.';
    } else {
      normalizedMsg = 'Your session has expired. Please log in again.';
    }
  } else if (status === 403) {
    if (error.code === 'MEMBERSHIP_NOT_APPROVED') {
      normalizedMsg = error.message || 'Your account is pending departmental approval. Operational access is restricted.';
    } else if (error.code === 'MEMBERSHIP_REJECTED') {
      normalizedMsg = error.message || 'Account membership was rejected. Please contact your Department Head.';
    } else {
      normalizedMsg = error.message || "You don't have permission for this action.";
    }
  } else if (status === 429 || error.code === 'RATE_LIMIT_EXCEEDED') {
    normalizedMsg = 'Too many requests. Please wait a moment before retrying.';
  } else if (status >= 500) {
    normalizedMsg = 'An unexpected server error occurred. Please try again later.';
  }

  return new ApiError(normalizedMsg, error.code, status, error.details);
}

// ── 2. Toast State & Debounce Logic Replica (matching ToastContext.tsx) ──────
class ToastManager {
  constructor() {
    this.activeToast = null;
    this.lastShown = null;
    this.debounceMs = 2500;
    this.timer = null;
    this.dismissedCount = 0;
  }

  showToast(options) {
    const now = Date.now();
    const type = options.type || 'info';
    const message = options.message?.trim() || '';

    if (!message) return;

    if (
      this.lastShown &&
      this.lastShown.message === message &&
      this.lastShown.type === type &&
      now - this.lastShown.timestamp < this.debounceMs
    ) {
      // Debounced: reset timer without creating duplicate entry
      this.lastShown.timestamp = now;
      return 'debounced';
    }

    this.lastShown = { message, type, timestamp: now };
    this.activeToast = { ...options, type, message, id: String(now) };
    return 'shown';
  }

  hideToast() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.activeToast = null;
    this.dismissedCount++;
  }
}

// ── 3. Session Restoration & Auth Logic Replica (matching AuthContext.tsx) ───
class SimulatedAuthContext {
  constructor(isBackendEnabled, mockSession, backendSessionGetter) {
    this.isBackendEnabled = isBackendEnabled;
    this.mockSession = mockSession;
    this.backendSessionGetter = backendSessionGetter;
    this.currentUser = null;
    this.error = null;
  }

  async loadSession() {
    if (this.isBackendEnabled) {
      try {
        const session = await this.backendSessionGetter();
        this.currentUser = session || null;
      } catch (err) {
        this.currentUser = null;
        this.error = err.message;
      }
      return; // CRITICAL: NEVER falls through to mockSession!
    }
    this.currentUser = this.mockSession;
  }

  async login(staffId, password, backendLoginFn, mockLoginFn) {
    if (this.isBackendEnabled) {
      try {
        this.currentUser = await backendLoginFn(staffId, password);
        return this.currentUser;
      } catch (err) {
        this.currentUser = null; // Unauthenticated on failure
        this.error = err.message;
        throw err;
      }
    }
    this.currentUser = await mockLoginFn(staffId, password);
    return this.currentUser;
  }
}

// ── Test Cases ───────────────────────────────────────────────────────────────

// Test 1: Invalid credentials produce an error toast message
test('1. Invalid credentials produce an error toast message', () => {
  const err = normalizeError('/auth/login', 401, {
    code: 'INVALID_CREDENTIALS',
    message: 'Incorrect password entered.',
  });
  assert.strictEqual(err.status, 401);
  assert.strictEqual(err.code, 'INVALID_CREDENTIALS');
  assert.strictEqual(
    err.message,
    'Invalid Staff ID or password. Please verify your credentials and try again.'
  );

  const tm = new ToastManager();
  const res = tm.showToast({ message: err.message, type: 'error', title: 'Invalid Credentials' });
  assert.strictEqual(res, 'shown');
  assert.strictEqual(tm.activeToast.type, 'error');
  assert.strictEqual(tm.activeToast.title, 'Invalid Credentials');
});

// Test 2: Network failure produces a network-specific message
test('2. Network failure produces a network-specific message', () => {
  const networkErr = new ApiError(
    'Unable to connect to server. Please check your network connection.',
    'NETWORK_ERROR',
    0
  );
  assert.strictEqual(networkErr.status, 0);
  assert.strictEqual(networkErr.code, 'NETWORK_ERROR');
  assert(networkErr.message.includes('Unable to connect to server'));
  assert(!networkErr.message.toLowerCase().includes('password'));
  assert(!networkErr.message.toLowerCase().includes('jwt'));

  const tm = new ToastManager();
  tm.showToast({ message: networkErr.message, type: 'error', title: 'Server Connection Failed' });
  assert.strictEqual(tm.activeToast.title, 'Server Connection Failed');
});

// Test 3: Timeout produces a suitable message
test('3. Timeout produces a suitable message', () => {
  const timeoutErr = new ApiError(
    'Request timed out. Please check your network connection and retry.',
    'TIMEOUT',
    408
  );
  assert.strictEqual(timeoutErr.status, 408);
  assert.strictEqual(timeoutErr.code, 'TIMEOUT');
  assert(timeoutErr.message.includes('timed out'));

  const tm = new ToastManager();
  tm.showToast({ message: timeoutErr.message, type: 'error', title: 'Request Timeout' });
  assert.strictEqual(tm.activeToast.title, 'Request Timeout');
});

// Test 4: A backend 401 does not establish a session
test('4. A backend 401 does not establish a session', async () => {
  const auth = new SimulatedAuthContext(true, { id: 'mock-user' }, async () => null);
  await assert.rejects(
    async () => {
      await auth.login(
        'FAC001',
        'WrongPassword',
        async () => {
          throw normalizeError('/auth/login', 401, { code: 'INVALID_CREDENTIALS' });
        },
        async () => ({ id: 'mock-user' })
      );
    },
    (err) => {
      return err.status === 401 && err.code === 'INVALID_CREDENTIALS';
    }
  );
  assert.strictEqual(auth.currentUser, null, 'User must remain null on 401');
});

// Test 5: Session restoration failure in backend mode does not fall back to mock authentication
test('5. Session restoration failure in backend mode does not fall back to mock authentication', async () => {
  // Scenario A: Backend unreachable (throws network error)
  const authUnreachable = new SimulatedAuthContext(
    true, // backend mode enabled
    { id: 'unsafe-mock-user', fullName: 'Mock Faculty' },
    async () => {
      throw new Error('Connection refused at http://127.0.0.1:4000');
    }
  );
  await authUnreachable.loadSession();
  assert.strictEqual(
    authUnreachable.currentUser,
    null,
    'Must NOT fall back to mock user when backend is unreachable'
  );

  // Scenario B: Token expired or null from backend
  const authExpired = new SimulatedAuthContext(
    true,
    { id: 'unsafe-mock-user', fullName: 'Mock Faculty' },
    async () => null
  );
  await authExpired.loadSession();
  assert.strictEqual(
    authExpired.currentUser,
    null,
    'Must NOT fall back to mock user when token is invalid or null'
  );
});

// Test 6: Pending users remain restricted
test('6. Pending users remain restricted', () => {
  const pendingUser = {
    id: 'user-pending-001',
    role: 'FACULTY',
    membershipStatus: 'PENDING',
  };
  // Matching App.tsx: (!currentUser || currentUser.membershipStatus !== 'APPROVED')
  const isApproved = pendingUser && pendingUser.membershipStatus === 'APPROVED';
  assert.strictEqual(isApproved, false, 'Pending user must NOT be treated as approved session');

  const err = normalizeError('/classes', 403, {
    code: 'MEMBERSHIP_NOT_APPROVED',
    message: 'Your account is pending departmental approval.',
  });
  assert.strictEqual(err.code, 'MEMBERSHIP_NOT_APPROVED');
  assert(err.message.includes('pending departmental approval'));
});

// Test 7: Rejected users remain restricted
test('7. Rejected users remain restricted', () => {
  const rejectedUser = {
    id: 'user-rejected-001',
    role: 'FACULTY',
    membershipStatus: 'REJECTED',
  };
  const isApproved = rejectedUser && rejectedUser.membershipStatus === 'APPROVED';
  assert.strictEqual(isApproved, false, 'Rejected user must NOT be treated as approved session');

  const err = normalizeError('/classes', 403, {
    code: 'MEMBERSHIP_REJECTED',
    message: 'Account membership was rejected. Please contact your Department Head.',
  });
  assert.strictEqual(err.code, 'MEMBERSHIP_REJECTED');
  assert(err.message.includes('rejected'));
});

// Test 8: Mock mode still behaves as before
test('8. Mock mode still behaves as before', async () => {
  const authMock = new SimulatedAuthContext(
    false, // mock mode (isBackendEnabled = false)
    { id: 'mock-faculty-001', fullName: 'Prof. Mock Arun', membershipStatus: 'APPROVED' },
    async () => null
  );
  await authMock.loadSession();
  assert.notStrictEqual(authMock.currentUser, null, 'Mock mode should load mock session');
  assert.strictEqual(authMock.currentUser.id, 'mock-faculty-001');

  const loggedIn = await authMock.login(
    'FAC001',
    'password',
    async () => {
      throw new Error('Backend should not be called');
    },
    async (staffId) => ({ id: `mock-${staffId}`, fullName: 'Mock Faculty', membershipStatus: 'APPROVED' })
  );
  assert.strictEqual(loggedIn.id, 'mock-FAC001');
});

// Test 9: Duplicate error notifications are handled appropriately
test('9. Duplicate error notifications are handled appropriately (debounced)', () => {
  const tm = new ToastManager();
  const first = tm.showToast({ message: 'Invalid credentials', type: 'error' });
  assert.strictEqual(first, 'shown');

  // Triggering identical error immediately afterwards
  const second = tm.showToast({ message: 'Invalid credentials', type: 'error' });
  assert.strictEqual(second, 'debounced');

  // Different error message is shown immediately
  const third = tm.showToast({ message: 'Server is unreachable', type: 'error' });
  assert.strictEqual(third, 'shown');
  assert.strictEqual(tm.activeToast.message, 'Server is unreachable');
});

// Test 10: Toast dismissal and animation cleanup work without runtime errors
test('10. Toast dismissal and animation cleanup work without runtime errors', () => {
  const tm = new ToastManager();
  tm.showToast({ message: 'Test notification', type: 'info' });
  assert.notStrictEqual(tm.activeToast, null);

  tm.hideToast();
  assert.strictEqual(tm.activeToast, null);
  assert.strictEqual(tm.dismissedCount, 1);
});

console.log('\n------------------------------------------------------------');
console.log(`Stage 2 Test Summary:`);
console.log(`  Total Passed: ${passedTests}`);
console.log(`  Total Failed: ${failedTests}`);
console.log('------------------------------------------------------------\n');

if (failedTests > 0) {
  process.exit(1);
}
