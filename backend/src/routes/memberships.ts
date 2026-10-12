/**
 * =============================================================================
 * DEPARTMENT MEMBERSHIP APPROVAL ROUTES (/api/v1/memberships)
 * HOD Operational Scope
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';
import { validateRejectionReason } from '../domain/lifecycle';

const rejectSchema = z.object({
  reason: z.string().min(1, 'A non-empty rejection reason is mandatory.'),
});

export const membershipRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);
  fastify.addHook('preHandler', blockPrincipalMutations);

  // GET /api/v1/memberships/pending
  fastify.get('/pending', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_HOD_SCOPE', message: 'Only Department HOD can review membership requests.' },
      });
    }

    const pending = await repository.listPendingStaff(user.homeDepartmentId);
    return reply.status(200).send({
      success: true,
      data: { pendingMemberships: pending },
    });
  });

  // POST /api/v1/memberships/:id/approve
  fastify.post('/:id/approve', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_HOD_SCOPE', message: 'Only Department HOD can approve membership requests.' },
      });
    }

    const { id } = request.params as { id: string };
    const target = await repository.findStaffById(id);
    if (!target) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Staff account not found.' } });
    }

    if (target.homeDepartmentId !== user.homeDepartmentId) {
      return reply.status(403).send({
        success: false,
        error: { code: 'DEPARTMENT_MISMATCH', message: 'You can only approve staff within your own department.' },
      });
    }

    const updated = await repository.updateStaff(target.id, { membershipStatus: 'APPROVED' });

    await repository.appendAuditEvent({
      action: 'APPROVE_MEMBERSHIP',
      targetType: 'STAFF_ACCOUNT',
      targetId: target.id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { staffId: updated.staffId, departmentId: user.homeDepartmentId },
    });

    return reply.status(200).send({
      success: true,
      data: { message: `Staff membership for ${updated.fullName} (${updated.staffId}) approved successfully.`, user: updated },
    });
  });

  // POST /api/v1/memberships/:id/reject
  fastify.post('/:id/reject', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_HOD_SCOPE', message: 'Only Department HOD can reject membership requests.' },
      });
    }

    const { id } = request.params as { id: string };
    const parseRes = rejectSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Rejection reason is mandatory.', details: parseRes.error.format() },
      });
    }

    const validatedReason = validateRejectionReason(parseRes.data.reason);

    const target = await repository.findStaffById(id);
    if (!target) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Staff account not found.' } });
    }

    if (target.homeDepartmentId !== user.homeDepartmentId) {
      return reply.status(403).send({
        success: false,
        error: { code: 'DEPARTMENT_MISMATCH', message: 'You can only reject staff within your own department.' },
      });
    }

    const updated = await repository.updateStaff(target.id, { membershipStatus: 'REJECTED' });

    await repository.appendAuditEvent({
      action: 'REJECT_MEMBERSHIP',
      targetType: 'STAFF_ACCOUNT',
      targetId: target.id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      reason: validatedReason,
      details: { staffId: updated.staffId, departmentId: user.homeDepartmentId },
    });

    return reply.status(200).send({
      success: true,
      data: { message: `Staff membership for ${updated.fullName} was rejected.`, user: updated },
    });
  });
};
