/**
 * =============================================================================
 * SECTION TRANSFER ROUTES (/api/v1/transfers)
 * CC submits transfer; HOD reviews and selects effective date.
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';

const requestTransferSchema = z.object({
  studentId: z.string().min(1),
  fromClassId: z.string().min(1),
  toClassId: z.string().min(1),
  reason: z.string().min(1, 'Reason for transfer is required.'),
});

const approveTransferSchema = z.object({
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Effective date must be YYYY-MM-DD format'),
});

const rejectTransferSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required.'),
});

export const transferRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);
  fastify.addHook('preHandler', blockPrincipalMutations);

  // GET /api/v1/transfers
  fastify.get('/', async (request, reply) => {
    const { status } = request.query as { status?: string };
    const list = await repository.listTransferRequests(status);
    return reply.status(200).send({ success: true, data: { transfers: list } });
  });

  // POST /api/v1/transfers/request
  fastify.post('/request', async (request, reply) => {
    const user = request.user!;

    const parseRes = requestTransferSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid payload', details: parseRes.error.format() },
      });
    }

    const { studentId, fromClassId, toClassId, reason } = parseRes.data;

    // Scope check: User must be CC for fromClassId
    if (!user.isCC || user.ccClassId !== fromClassId) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_CC_SCOPE', message: 'Only appointed CC of origin class can initiate section transfer.' },
      });
    }

    const reqId = `txfr-${Date.now()}`;
    const newReq = await repository.createTransferRequest({
      id: reqId,
      studentId,
      fromClassId,
      toClassId,
      reason,
      status: 'PENDING',
      requestedBy: user.id,
      requestedAt: new Date().toISOString(),
    });

    await repository.appendAuditEvent({
      action: 'REQUEST_SECTION_TRANSFER',
      targetType: 'SECTION_TRANSFER_REQUEST',
      targetId: reqId,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: 'CC',
      details: { studentId, fromClassId, toClassId, reason },
    });

    return reply.status(201).send({
      success: true,
      data: { transferRequest: newReq, message: 'Transfer request submitted to HOD for decision.' },
    });
  });

  // POST /api/v1/transfers/:id/approve
  fastify.post('/:id/approve', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can approve section transfers.' } });
    }

    const { id } = request.params as { id: string };
    const reqItem = await repository.getTransferRequestById(id);
    if (!reqItem) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Transfer request not found.' } });
    }

    const parseRes = approveTransferSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Effective date required in YYYY-MM-DD format', details: parseRes.error.format() },
      });
    }

    const { effectiveDate } = parseRes.data;

    // Execute atomic membership cutover on effectiveDate
    await repository.transferStudentSection(
      reqItem.studentId,
      reqItem.fromClassId,
      reqItem.toClassId,
      effectiveDate,
      user.id
    );

    const updated = await repository.updateTransferRequest(id, {
      status: 'APPROVED',
      reviewedBy: user.id,
      reviewedAt: new Date().toISOString(),
      effectiveDate,
    });

    await repository.appendAuditEvent({
      action: 'APPROVE_SECTION_TRANSFER',
      targetType: 'SECTION_TRANSFER_REQUEST',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { effectiveDate, fromClassId: reqItem.fromClassId, toClassId: reqItem.toClassId },
    });

    return reply.status(200).send({
      success: true,
      data: { transferRequest: updated, message: `Transfer approved. Membership cutover scheduled for ${effectiveDate}.` },
    });
  });

  // POST /api/v1/transfers/:id/reject
  fastify.post('/:id/reject', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can reject section transfers.' } });
    }

    const { id } = request.params as { id: string };
    const parseRes = rejectTransferSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Rejection reason is required', details: parseRes.error.format() },
      });
    }

    const updated = await repository.updateTransferRequest(id, {
      status: 'REJECTED',
      reviewedBy: user.id,
      reviewedAt: new Date().toISOString(),
      rejectionReason: parseRes.data.reason,
    });

    await repository.appendAuditEvent({
      action: 'REJECT_SECTION_TRANSFER',
      targetType: 'SECTION_TRANSFER_REQUEST',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      reason: parseRes.data.reason,
      details: {
        fromClassId: updated.fromClassId,
        toClassId: updated.toClassId,
        studentId: updated.studentId,
      },
    });

    return reply.status(200).send({
      success: true,
      data: { transferRequest: updated, message: 'Transfer request rejected by HOD.' },
    });
  });
};
