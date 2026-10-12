/**
 * =============================================================================
 * CLIENT-SIDE AUTHENTICATION SECURITY & VALIDATION UTILITIES
 * =============================================================================
 */

export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const COMMON_PASSWORDS_BLACKLIST = new Set([
  'password',
  'password123',
  'password@123',
  '12345678',
  '123456789',
  'qwerty123',
  'admin123',
  'welcome123',
  'college123',
  'faculty123',
  'hod12345',
  'campus123',
  'letmein123',
  'changeme123',
]);

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates email according to Phase 2:
 * - Reject leading, trailing, and internal whitespace with a clear message.
 * - Never silently remove internal email whitespace.
 * - Length bounds: 5 to 254 chars.
 */
export function validateEmail(email: unknown): ValidationResult {
  if (typeof email !== 'string') {
    return { valid: false, error: 'Email address must be a string.' };
  }

  if (/\s/.test(email)) {
    return {
      valid: false,
      error: 'Email address must not contain leading, trailing, or internal whitespace.',
    };
  }

  if (email.length < 5) {
    return { valid: false, error: 'Email address is too short (minimum 5 characters).' };
  }

  if (email.length > 254) {
    return { valid: false, error: 'Email address exceeds maximum permitted length (254 characters).' };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, error: 'Invalid email address syntax.' };
  }

  return { valid: true };
}

/**
 * Validates password according to Phase 3:
 * - Preserve password characters exactly; never trim.
 * - Enforce length policy: min 8, max 128.
 * - Require mixed characters (upper, lower, digit, special).
 * - Reject common passwords.
 */
export function validatePassword(password: unknown): ValidationResult {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password must be a string.' };
  }

  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters in length.' };
  }

  if (password.length > 128) {
    return { valid: false, error: 'Password must not exceed 128 characters.' };
  }

  if (COMMON_PASSWORDS_BLACKLIST.has(password.toLowerCase())) {
    return { valid: false, error: 'This password is too common and easily compromised. Please choose a stronger password.' };
  }

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper || !hasLower || !hasDigit || !hasSpecial) {
    return {
      valid: false,
      error: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
    };
  }

  return { valid: true };
}
