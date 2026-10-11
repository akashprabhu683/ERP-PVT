/**
 * =============================================================================
 * AUTHENTICATION & REGISTRATION ROUTES (/api/v1/auth)
 * Phase 1: Staff lookup/creation now reads from PostgreSQL via staffRepository.
 * All other domains still use the in-memory repository.
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { repository } from '../storage/dbRepository'; // Prisma-backed: audit events now persisted to PostgreSQL
import * as staffRepo from '../storage/staffRepository'; // CC-aware staff lookup/creation
import { authenticateToken, signAccessToken, signRefreshToken } from '../middleware/auth';

const loginSchema = z.object({
  staffId: z.string().min(1, 'Staff ID is required'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  staffId: z.string().min(3, 'Staff ID must be at least 3 characters'),
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Valid phone number is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['FACULTY', 'HOD']),
  departmentId: z.string().min(1, 'Department ID is required'),
  designation: z.string().min(1, 'Designation is required'),
  qualification: z.string().min(1, 'Qualification is required'),
  age: z.number().int().min(21).max(75).optional(),
});

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/v1/auth/login
  fastify.post('/login', async (request, reply) => {
    const parseRes = loginSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid login parameters', details: parseRes.error.format() },
      });
    }

    const { staffId, password } = parseRes.data;
    // ── PHASE 1: Read from PostgreSQL ──────────────────────────────────────
    const staff = await staffRepo.findStaffByStaffId(staffId);

    if (!staff) {
      return reply.status(401).send({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: `Staff ID or email "${staffId}" not found in College records.` },
      });
    }

    const isMatch = bcrypt.compareSync(password, staff.passwordHash);
    if (!isMatch) {
      return reply.status(401).send({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect password entered.' },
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

    const accessToken  = signAccessToken(authContext);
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

  // GET /api/v1/auth/me
  fastify.get('/me', { preHandler: [authenticateToken] }, async (request, reply) => {
    return reply.status(200).send({
      success: true,
      data: {
        user: request.user,
      },
    });
  });

  // POST /api/v1/auth/register
  fastify.post('/register', async (request, reply) => {
    const parseRes = registerSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid registration payload', details: parseRes.error.format() },
      });
    }

    const data = parseRes.data;
    // ── PHASE 1: Check uniqueness in PostgreSQL ────────────────────────────
    const existing = await staffRepo.findStaffByStaffId(data.staffId);
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: { code: 'STAFF_ID_EXISTS', message: `Staff ID "${data.staffId}" is already registered. Please login.` },
      });
    }

    const salt         = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(data.password, salt);

    // ── PHASE 1: Persist in PostgreSQL ────────────────────────────────────
    const newStaff = await staffRepo.createStaff({
      staffId:          data.staffId.trim().toUpperCase(),
      fullName:         data.fullName.trim(),
      email:            data.email.trim(),
      phone:            data.phone.trim(),
      passwordHash,
      systemRole:       data.role,
      homeDepartmentId: data.departmentId,
      designation:      data.designation.trim(),
      qualification:    data.qualification.trim(),
    });

    // Persist audit event to PostgreSQL via dbRepository
    await repository.appendAuditEvent({
      action:     'STAFF_REGISTER',
      targetType: 'STAFF_ACCOUNT',
      targetId:   newStaff.id,
      actorId:    newStaff.id,
      actorName:  newStaff.fullName,
      actorRole:  newStaff.systemRole,
      details:    { staffId: newStaff.staffId, departmentId: newStaff.homeDepartmentId },
    });

    return reply.status(201).send({
      success: true,
      data: {
        message: 'Registration submitted successfully. Account is PENDING approval by Department HOD.',
        user: {
          id:               newStaff.id,
          staffId:          newStaff.staffId,
          fullName:         newStaff.fullName,
          email:            newStaff.email,
          role:             newStaff.systemRole,
          membershipStatus: newStaff.membershipStatus,
        },
      },
    });
  });
};
