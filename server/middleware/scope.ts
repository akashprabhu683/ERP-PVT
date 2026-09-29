/**
 * =============================================================================
 * AUTHORIZATION & SCOPE GUARDS
 * Enforces role boundaries, department isolation, and Principal read-only lock.
 * =============================================================================
 */

import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Ensures user has APPROVED institutional membership.
 * PENDING and REJECTED accounts are blocked from all operational actions.
 */
export const requireApprovedMembership = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  if (!request.user || request.user.membershipStatus !== 'APPROVED') {
    return reply.status(403).send({
      success: false,
      error: {
        code: 'MEMBERSHIP_NOT_APPROVED',
        message: 'Operational access denied: Your institutional department membership is PENDING approval or has been REJECTED.',
      },
    });
  }
};

/**
 * Enforces the strict Principal Read-Only Governance Rule:
 * Principal accounts have institutional executive oversight but are strictly forbidden
 * from executing mutations (marking attendance, approvals, transfers, edits, etc.).
 */
export const blockPrincipalMutations = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  if (request.user?.role === 'PRINCIPAL') {
    return reply.status(403).send({
      success: false,
      error: {
        code: 'PRINCIPAL_READ_ONLY_ACCESS',
        message: 'Security Policy: Principal account has strictly read-only executive oversight. Mutation actions are denied.',
      },
    });
  }
};

/**
 * Ensures user is Faculty or HOD.
 */
export const requireFaculty = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  await requireApprovedMembership(request, reply);
  if (reply.sent) return;

  if (request.user?.role !== 'FACULTY' && request.user?.role !== 'HOD') {
    return reply.status(403).send({
      success: false,
      error: {
        code: 'FORBIDDEN_ROLE',
        message: 'Action permitted only for Academic Faculty.',
      },
    });
  }
};

/**
 * Ensures user is Class Coordinator (CC) with oversight authority for the specified class.
 */
export const requireCCForClass = (getClassId: (req: FastifyRequest) => string) => {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await requireApprovedMembership(request, reply);
    if (reply.sent) return;

    const targetClassId = getClassId(request);
    const user = request.user;

    if (!user || !user.isCC || user.ccClassId !== targetClassId) {
      return reply.status(403).send({
        success: false,
        error: {
          code: 'FORBIDDEN_CC_SCOPE',
          message: `Class Coordinator oversight denied: You are not appointed as Class Coordinator for class "${targetClassId}".`,
        },
      });
    }
  };
};

/**
 * Ensures user is HOD of the specified department.
 */
export const requireHODForDepartment = (getDepartmentId: (req: FastifyRequest) => string) => {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await requireApprovedMembership(request, reply);
    if (reply.sent) return;

    const targetDeptId = getDepartmentId(request);
    const user = request.user;

    if (!user || user.role !== 'HOD' || user.homeDepartmentId !== targetDeptId) {
      return reply.status(403).send({
        success: false,
        error: {
          code: 'FORBIDDEN_HOD_SCOPE',
          message: `Department HOD operational authority denied: You are not authorized for department "${targetDeptId}".`,
        },
      });
    }
  };
};

/**
 * Ensures user is Principal.
 */
export const requirePrincipal = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  await requireApprovedMembership(request, reply);
  if (reply.sent) return;

  if (request.user?.role !== 'PRINCIPAL') {
    return reply.status(403).send({
      success: false,
      error: {
        code: 'FORBIDDEN_PRINCIPAL_ROLE',
        message: 'Action permitted only for Principal account.',
      },
    });
  }
};
