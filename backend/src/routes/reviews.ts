/**
 * =============================================================================
 * HOD ATTENDANCE REVIEWS & DECISION ROUTES (/api/v1/reviews)
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';
import { assertCanTransitionLifecycle, validateRejectionReason } from '../domain/lifecycle';
import { evaluateHODEditingWindow, getServerTimeInKolkata } from '../domain/schedule';
import { aggregateAttendanceStats, RollCallStatus } from '../domain/calculations';

const rejectSessionSchema = z.object({
  reason: z.string().min(1, 'A non-empty rejection reason is mandatory.'),
});

const hodEditSchema = z.object({
  edits: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(['P', 'A', 'OD']),
      remarks: z.string().max(255).optional(),
    })
  ).min(1),
  reason: z.string().min(1, 'HOD modification reason is required.'),
});

export const reviewRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);
  fastify.addHook('preHandler', blockPrincipalMutations);

  // GET /api/v1/reviews/pending
  fastify.get('/pending', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can view pending review list.' } });
    }

    const pendingSubmitted = await repository.listSessions({ academicStatus: 'SUBMITTED' });
    const pendingResubmitted = await repository.listSessions({ academicStatus: 'RESUBMITTED' });

    return reply.status(200).send({
      success: true,
      data: {
        pendingReviews: [...pendingSubmitted, ...pendingResubmitted],
      },
    });
  });

  // POST /api/v1/reviews/:id/accept
  fastify.post('/:id/accept', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can accept attendance.' } });
    }

    const { id } = request.params as { id: string };
    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    assertCanTransitionLifecycle(session.academicStatus, 'ACCEPTED');

    session.academicStatus = 'ACCEPTED';
    session.hodReviewedBy = user.id;
    session.hodReviewedAt = new Date().toISOString();
    session.updatedAt = new Date().toISOString();

    const updated = await repository.saveSession(session);

    await repository.appendAuditEvent({
      action: 'ACCEPT_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { classId: session.classId, periodId: session.periodId },
    });

    return reply.status(200).send({
      success: true,
      data: { session: updated, message: 'Attendance session verified and marked ACCEPTED.' },
    });
  });

  // POST /api/v1/reviews/:id/reject
  fastify.post('/:id/reject', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can reject attendance.' } });
    }

    const { id } = request.params as { id: string };
    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    assertCanTransitionLifecycle(session.academicStatus, 'REJECTED');

    const parseRes = rejectSessionSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Non-empty rejection reason is required.', details: parseRes.error.format() },
      });
    }

    const reason = validateRejectionReason(parseRes.data.reason);

    session.academicStatus = 'REJECTED';
    session.rejectionReason = reason;
    session.hodReviewedBy = user.id;
    session.hodReviewedAt = new Date().toISOString();
    session.updatedAt = new Date().toISOString();

    const updated = await repository.saveSession(session);

    await repository.appendAuditEvent({
      action: 'REJECT_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      reason,
      details: { classId: session.classId, periodId: session.periodId },
    });

    return reply.status(200).send({
      success: true,
      data: { session: updated, message: 'Attendance rejected and sent back to faculty for correction.' },
    });
  });

  // PATCH /api/v1/reviews/:id/edit
  fastify.patch('/:id/edit', async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can execute HOD window edits.' } });
    }

    const { id } = request.params as { id: string };
    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    // Terminal FINAL is immutable
    if (session.academicStatus === 'FINAL') {
      return reply.status(403).send({
        success: false,
        error: { code: 'SESSION_FINAL_IMMUTABLE', message: 'Session has been marked FINAL and is permanently immutable.' },
      });
    }

    // Evaluate HOD editing window rule: open until end of following teaching period
    const bypassWindow = process.env.NODE_ENV !== 'production' && request.headers['x-test-bypass-window'] === 'true';
    const windowCheck = evaluateHODEditingWindow(session.periodId, session.sessionDate);
    if (!bypassWindow && !windowCheck.canEdit) {
      return reply.status(403).send({
        success: false,
        error: { code: 'HOD_WINDOW_EXPIRED', message: windowCheck.reason },
      });
    }

    const parseRes = hodEditSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid HOD edit payload', details: parseRes.error.format() },
      });
    }

    // Apply HOD edits (NOTE: HOD edits do NOT consume the CC 2-edit allowance)
    const statusMap = new Map<string, RollCallStatus>();
    session.records.forEach((r) => statusMap.set(r.studentId, r.status));
    parseRes.data.edits.forEach((e) => statusMap.set(e.studentId, e.status as RollCallStatus));

    const updatedRecordsList = Array.from(statusMap.entries()).map(([_, status]) => ({ status }));
    const newStats = aggregateAttendanceStats(updatedRecordsList);

    session.presentCount = newStats.presentCount;
    session.absentCount = newStats.absentCount;
    session.odCount = newStats.odCount;
    session.updatedAt = new Date().toISOString();

    await repository.saveSession(session);

    await repository.appendAuditEvent({
      action: 'HOD_EDIT_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      reason: parseRes.data.reason,
      details: {
        windowClosesAt: windowCheck.followingPeriodEndTime,
        editsCount: parseRes.data.edits.length,
      },
    });

    return reply.status(200).send({
      success: true,
      data: {
        message: 'Attendance record modified by HOD during permitted window.',
        session,
      },
    });
  });
};
