/**
 * =============================================================================
 * AUTHENTICATION MIDDLEWARE
 * Verifies JWT tokens and attaches authenticated staff context.
 * =============================================================================
 */

import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { repository } from '../storage/dbRepository';
import { findStaffById } from '../storage/staffRepository'; // Phase 1: Prisma-backed

export interface AuthContext {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  role: 'SUPERADMIN' | 'PRINCIPAL' | 'HOD' | 'FACULTY';
  homeDepartmentId?: string;
  isCC: boolean;
  ccClassId?: string;
  membershipStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthContext;
  }
}

export const signAccessToken = (user: AuthContext): string => {
  return jwt.sign(
    {
      sub: user.id,
      staffId: user.staffId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      homeDepartmentId: user.homeDepartmentId,
      isCC: user.isCC,
      ccClassId: user.ccClassId,
      membershipStatus: user.membershipStatus,
    },
    env.JWT_SECRET,
    { expiresIn: '15m' }
  );
};

export const signRefreshToken = (userId: string): string => {
  return jwt.sign({ sub: userId }, env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' });
};

export const authenticateToken = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication token missing or invalid format. Expected: Bearer <token>',
      },
    });
    return;
  }

  const token = authHeader.substring(7);

  const isRevoked = await repository.isTokenRevoked(token);
  if (isRevoked) {
    reply.status(401).send({
      success: false,
      error: {
        code: 'TOKEN_REVOKED',
        message: 'Authentication token has been revoked or session logged out.',
      },
    });
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as any;
    // Always refresh with authoritative DB record to prevent stale token claims
    const staff = await findStaffById(payload.sub);
    if (!staff) {
      reply.status(401).send({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'Staff account associated with token no longer exists.',
        },
      });
      return;
    }

    const isSuperAdmin = staff.staffId === 'SUPER001' || staff.email === 'superadmin@college.edu';
    request.user = {
      id: staff.id,
      staffId: staff.staffId,
      fullName: staff.fullName,
      email: staff.email,
      role: isSuperAdmin ? 'SUPERADMIN' : staff.systemRole,
      homeDepartmentId: staff.homeDepartmentId,
      isCC: staff.isCC,
      ccClassId: staff.ccClassId,
      membershipStatus: staff.membershipStatus,
    };
  } catch (err: any) {
    reply.status(401).send({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: err.name === 'TokenExpiredError' ? 'Authentication token has expired.' : 'Invalid authentication token.',
      },
    });
  }
};
