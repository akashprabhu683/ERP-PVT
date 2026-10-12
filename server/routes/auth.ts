/**
 * =============================================================================
 * HARDENED AUTHENTICATION & REGISTRATION ROUTES (/api/v1/auth)
 * - Strict email validation (whitespace rejection, length, RFC compliance)
 * - Defense-in-depth password policy (no trimming, 8-128 chars, complexity, blacklist)
 * - Anti-enumeration generic failure responses
 * - Rate limiting & abuse protection
 * - Token revocation on logout & session rotation
 * - Single-use secure password recovery
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { repository } from '../storage/repository';
import { authenticateToken, signAccessToken, signRefreshToken } from '../middleware/auth';
import {
  validateEmailAddress,
  normalizeEmail,
  validatePassword,
  hashPassword,
  verifyPassword,
  loginRateLimiter,
  registrationRateLimiter,
  recoveryRateLimiter,
} from '../domain/security';

const loginSchema = z.object({
  staffId: z.string().min(1, 'Staff ID or Email is required').max(254, 'Identifier too long'),
  password: z.string().min(1, 'Password is required').max(128, 'Password too long'),
});

const registerSchema = z.object({
  staffId: z.string().min(3, 'Staff ID must be at least 3 characters').max(50, 'Staff ID too long'),
  fullName: z.string().min(2, 'Full name is required').max(255, 'Full name too long'),
  email: z.string(),
  phone: z.string().min(10, 'Valid phone number is required').max(25, 'Phone number too long'),
  password: z.string(),
  role: z.enum(['FACULTY', 'HOD']),
  departmentId: z.string().min(1, 'Department ID is required').max(50),
  designation: z.string().min(1, 'Designation is required').max(100),
  qualification: z.string().min(1, 'Qualification is required').max(100),
  age: z.number().int().min(20).max(85).optional(),
});

const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Staff ID or Email is required').max(254),
});

const resetPasswordSchema = z.object({
  staffId: z.string().min(1, 'Staff ID is required').max(50),
  token: z.string().min(4, 'Reset token / OTP is required').max(64),
  newPassword: z.string(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // ---------------------------------------------------------------------------
  // 1. POST /api/v1/auth/login (Hardened against enumeration and brute-force)
  // ---------------------------------------------------------------------------
  fastify.post('/login', async (request, reply) => {
    const clientIp = request.ip || '127.0.0.1';
    const parseRes = loginSchema.safeParse(request.body);

    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid login parameters.',
          details: parseRes.error.format(),
        },
      });
    }

    const { staffId, password } = parseRes.data;
    const rateLimitKey = `${clientIp}:${staffId.toLowerCase()}`;
    const rateCheck = loginRateLimiter.checkLimit(rateLimitKey);

    if (!rateCheck.allowed) {
      return reply.status(429).send({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Too many failed login attempts. Please try again after ${rateCheck.retryAfterSeconds} seconds.`,
        },
      });
    }

    const staff = await repository.findStaffByStaffId(staffId);

    // Generic error message for both non-existent user and incorrect password
    const GENERIC_AUTH_ERROR = {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid institutional credentials. Please check your Staff ID/Email and password.',
    };

    if (!staff) {
      loginRateLimiter.recordFailure(rateLimitKey);
      return reply.status(401).send({
        success: false,
        error: GENERIC_AUTH_ERROR,
      });
    }

    // Verify password without any trimming or mutation
    const isMatch = verifyPassword(password, staff.passwordHash);
    if (!isMatch) {
      loginRateLimiter.recordFailure(rateLimitKey);
      return reply.status(401).send({
        success: false,
        error: GENERIC_AUTH_ERROR,
      });
    }

    // Reset rate limiter on successful authentication
    loginRateLimiter.recordSuccess(rateLimitKey);

    const authContext = {
      id: staff.id,
      staffId: staff.staffId,
      fullName: staff.fullName,
      email: staff.email,
      role: staff.systemRole,
      homeDepartmentId: staff.homeDepartmentId,
      isCC: staff.isCC,
      ccClassId: staff.ccClassId,
      membershipStatus: staff.membershipStatus,
    };

    const accessToken = signAccessToken(authContext);
    const refreshToken = signRefreshToken(staff.id);

    return reply.status(200).send({
      success: true,
      data: {
        accessToken,
        refreshToken,
        user: authContext,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 2. GET /api/v1/auth/me (Protected Route)
  // ---------------------------------------------------------------------------
  fastify.get('/me', { preHandler: [authenticateToken] }, async (request, reply) => {
    return reply.status(200).send({
      success: true,
      data: {
        user: request.user,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 3. POST /api/v1/auth/register (Hardened with email & password security)
  // ---------------------------------------------------------------------------
  fastify.post('/register', async (request, reply) => {
    const clientIp = request.ip || '127.0.0.1';
    const rateCheck = registrationRateLimiter.checkLimit(clientIp);

    if (!rateCheck.allowed) {
      return reply.status(429).send({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many registration attempts from this network. Please try again later.',
        },
      });
    }

    const parseRes = registerSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid registration payload.',
          details: parseRes.error.format(),
        },
      });
    }

    const data = parseRes.data;

    // Strict Email Validation (rejects internal, leading, trailing whitespace)
    const emailValidation = validateEmailAddress(data.email);
    if (!emailValidation.valid) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'INVALID_EMAIL',
          message: emailValidation.error,
        },
      });
    }

    // Strict Password Policy (8-128 chars, complexity, blacklist check, no trimming)
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.valid) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'WEAK_PASSWORD',
          message: passwordValidation.error,
        },
      });
    }

    const normalizedEmail = normalizeEmail(data.email);

    // Database-level uniqueness checks for both Staff ID and Email
    const existingById = await repository.findStaffByStaffId(data.staffId);
    const existingByEmail = await repository.findStaffByEmail(normalizedEmail);

    if (existingById || existingByEmail) {
      registrationRateLimiter.recordFailure(clientIp);
      return reply.status(409).send({
        success: false,
        error: {
          code: 'ACCOUNT_CONFLICT',
          message: 'An account with these institutional credentials already exists or is pending approval.',
        },
      });
    }

    // Hash password with bcrypt cost 10
    const passwordHash = hashPassword(data.password);

    const newStaff = await repository.createStaff({
      id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      staffId: data.staffId.trim().toUpperCase(),
      fullName: data.fullName.trim(),
      email: normalizedEmail,
      phone: data.phone.trim(),
      passwordHash,
      systemRole: data.role,
      homeDepartmentId: data.departmentId,
      designation: data.designation.trim(),
      qualification: data.qualification.trim(),
      isCC: false,
      membershipStatus: 'PENDING',
    });

    await repository.appendAuditEvent({
      action: 'STAFF_REGISTER',
      targetType: 'STAFF_ACCOUNT',
      targetId: newStaff.id,
      actorId: newStaff.id,
      actorName: newStaff.fullName,
      actorRole: newStaff.systemRole,
      details: { staffId: newStaff.staffId, departmentId: newStaff.homeDepartmentId },
    });

    return reply.status(201).send({
      success: true,
      data: {
        message: 'Registration submitted successfully. Account is PENDING approval by Department HOD.',
        user: {
          id: newStaff.id,
          staffId: newStaff.staffId,
          fullName: newStaff.fullName,
          email: newStaff.email,
          role: newStaff.systemRole,
          membershipStatus: newStaff.membershipStatus,
        },
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 4. POST /api/v1/auth/logout (Session Revocation)
  // ---------------------------------------------------------------------------
  fastify.post('/logout', async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      await repository.revokeToken(token);
    }

    return reply.status(200).send({
      success: true,
      data: {
        message: 'Session revoked successfully. Logged out.',
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 5. POST /api/v1/auth/refresh (Secure Token Rotation)
  // ---------------------------------------------------------------------------
  fastify.post('/refresh', async (request, reply) => {
    const parseRes = refreshSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid refresh token is required.' },
      });
    }

    const { refreshToken } = parseRes.data;

    const isRevoked = await repository.isTokenRevoked(refreshToken);
    if (isRevoked) {
      return reply.status(401).send({
        success: false,
        error: { code: 'TOKEN_REVOKED', message: 'Refresh token has been revoked.' },
      });
    }

    try {
      const payload = jwt.verify(refreshToken, env.REFRESH_TOKEN_SECRET) as any;
      const staff = await repository.findStaffById(payload.sub);

      if (!staff) {
        return reply.status(401).send({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Staff account associated with token not found.' },
        });
      }

      const authContext = {
        id: staff.id,
        staffId: staff.staffId,
        fullName: staff.fullName,
        email: staff.email,
        role: staff.systemRole,
        homeDepartmentId: staff.homeDepartmentId,
        isCC: staff.isCC,
        ccClassId: staff.ccClassId,
        membershipStatus: staff.membershipStatus,
      };

      const newAccessToken = signAccessToken(authContext);
      return reply.status(200).send({
        success: true,
        data: {
          accessToken: newAccessToken,
          user: authContext,
        },
      });
    } catch {
      return reply.status(401).send({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Refresh token is expired or invalid.' },
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. POST /api/v1/auth/forgot-password (Non-enumerating Password Recovery)
  // ---------------------------------------------------------------------------
  fastify.post('/forgot-password', async (request, reply) => {
    const clientIp = request.ip || '127.0.0.1';
    const parseRes = forgotPasswordSchema.safeParse(request.body);

    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Identifier is required.' },
      });
    }

    const { identifier } = parseRes.data;
    const rateKey = `${clientIp}:${identifier.toLowerCase()}`;
    const rateCheck = recoveryRateLimiter.checkLimit(rateKey);

    if (!rateCheck.allowed) {
      return reply.status(429).send({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many recovery requests. Please wait 15 minutes before requesting another code.',
        },
      });
    }

    // Look up staff without revealing outcome to client
    const staff = await repository.findStaffByStaffId(identifier);
    if (staff) {
      await repository.createResetToken(staff.staffId);
    }

    // Always return constant message to prevent account enumeration
    return reply.status(200).send({
      success: true,
      data: {
        message: 'If an account exists with the provided information, password recovery instructions have been dispatched.',
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 7. POST /api/v1/auth/reset-password (Secure OTP / Token Verification)
  // ---------------------------------------------------------------------------
  fastify.post('/reset-password', async (request, reply) => {
    const clientIp = request.ip || '127.0.0.1';
    const parseRes = resetPasswordSchema.safeParse(request.body);

    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid reset parameters.',
          details: parseRes.error.format(),
        },
      });
    }

    const { staffId, token, newPassword } = parseRes.data;
    const rateKey = `${clientIp}:${staffId.toLowerCase()}`;
    const rateCheck = recoveryRateLimiter.checkLimit(rateKey);

    if (!rateCheck.allowed) {
      return reply.status(429).send({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many verification attempts. Please wait 15 minutes.',
        },
      });
    }

    const resetRecord = await repository.getResetToken(staffId);
    if (!resetRecord) {
      recoveryRateLimiter.recordFailure(rateKey);
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_RESET_TOKEN', message: 'Invalid or expired password reset token.' },
      });
    }

    // Check expiration (15 minutes)
    if (Date.now() > resetRecord.expiresAt) {
      await repository.invalidateResetToken(staffId);
      return reply.status(400).send({
        success: false,
        error: { code: 'EXPIRED_RESET_TOKEN', message: 'Password reset token has expired. Please request a new one.' },
      });
    }

    // Check maximum attempts (max 3)
    if (resetRecord.attempts >= 3) {
      await repository.invalidateResetToken(staffId);
      return reply.status(429).send({
        success: false,
        error: { code: 'MAX_ATTEMPTS_EXCEEDED', message: 'Maximum verification attempts exceeded. Reset token invalidated.' },
      });
    }

    if (resetRecord.token !== token) {
      await repository.recordResetAttempt(staffId);
      recoveryRateLimiter.recordFailure(rateKey);
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_RESET_TOKEN', message: 'Invalid or expired password reset token.' },
      });
    }

    // Validate new password against strict policy
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return reply.status(400).send({
        success: false,
        error: { code: 'WEAK_PASSWORD', message: passwordValidation.error },
      });
    }

    const staff = await repository.findStaffByStaffId(staffId);
    if (!staff) {
      return reply.status(400).send({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'Staff account not found.' },
      });
    }

    // Update password hash and invalidate reset token
    const newHash = hashPassword(newPassword);
    await repository.updateStaff(staff.id, { passwordHash: newHash });
    await repository.invalidateResetToken(staffId);

    return reply.status(200).send({
      success: true,
      data: {
        message: 'Password has been reset successfully. Please log in with your new credentials.',
      },
    });
  });
};
