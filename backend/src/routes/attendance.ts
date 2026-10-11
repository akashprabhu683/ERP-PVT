/**
 * =============================================================================
 * ATTENDANCE OPERATIONS ROUTES (/api/v1/attendance)
 * Roll call submission, correction resubmissions, CC edit allowances, and final locking.
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository, DbAttendanceRecord } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';
import { aggregateAttendanceStats, validateRosterCompletion, RollCallStatus } from '../domain/calculations';
import { assertCanTransitionLifecycle } from '../domain/lifecycle';
import { evaluateCCBatchEdits, ProposedStudentEdit } from '../domain/editControl';
import { getServerTimeInKolkata } from '../domain/schedule';

const recordInputSchema = z.object({
  studentId: z.string().min(1),
  status: z.enum(['P', 'A', 'OD']),
  remarks: z.string().max(255).optional(),
});

const submitSessionSchema = z.object({
  assignmentId: z.string().min(1),
  periodId: z.enum(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']),
  records: z.array(recordInputSchema).min(1, 'At least one student record is required'),
  clientOperationId: z.string().min(1).max(128).optional(),
});

const ccEditSchema = z.object({
  edits: z.array(
    z.object({
      studentId: z.string().min(1),
      fromStatus: z.enum(['P', 'A', 'OD']),
      toStatus: z.enum(['P', 'A', 'OD']),
    })
  ).min(1, 'At least one student edit is required in batch'),
});

export const attendanceRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);

  // GET /api/v1/attendance/sessions
  fastify.get('/sessions', async (request, reply) => {
    const { facultyId, departmentId, date, status, classId } = request.query as any;
    const user = request.user!;

    // Scope check: Regular faculty can only list their own sessions
    const effectiveFacultyId = user.role === 'FACULTY' && !user.isCC ? user.id : facultyId;

    const sessions = await repository.listSessions({
      facultyId: effectiveFacultyId,
      departmentId,
      sessionDate: date,
      academicStatus: status,
      classId,
    });

    return reply.status(200).send({
      success: true,
      data: { sessions },
    });
  });

  // GET /api/v1/attendance/sessions/:id
  fastify.get('/sessions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Attendance session not found.' } });
    }

    const editAllowance = await repository.getCCEditAllowance(id);

    return reply.status(200).send({
      success: true,
      data: {
        session,
        editAllowance,
      },
    });
  });

  // POST /api/v1/attendance/sessions
  fastify.post('/sessions', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;

    const parseRes = submitSessionSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid session payload', details: parseRes.error.format() },
      });
    }

    const { assignmentId, periodId, records, clientOperationId } = parseRes.data;

    // Idempotency check
    if (clientOperationId) {
      const existingOp = await repository.getSyncOperation(clientOperationId);
      if (existingOp && existingOp.status === 'SUCCESS') {
        const cachedSession = await repository.getSessionById(existingOp.entityId);
        return reply.status(200).send({
          success: true,
          data: { session: cachedSession, idempotentReplay: true },
        });
      }
    }

    const asg = await repository.getAssignmentById(assignmentId);
    if (!asg) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Teaching assignment not found.' } });
    }

    // Authorization check: User must be timetabled faculty OR approved substitute
    if (asg.staffId !== user.id && user.role !== 'HOD') {
      return reply.status(403).send({
        success: false,
        error: { code: 'UNAUTHORIZED_TEACHER', message: 'You are not assigned to teach this session.' },
      });
    }

    const serverTime = getServerTimeInKolkata();
    const todayStr = serverTime.dateStr;

    // Fetch active roster from authoritative database
    const activeRoster = await repository.getActiveRosterForClass(asg.classId, todayStr);
    const rosterStudentIds = activeRoster.map((s) => s.id);

    // Enforce server-side roster completion: Every student must have a valid status
    const completionValidation = validateRosterCompletion(rosterStudentIds, records);
    if (!completionValidation.isComplete) {
      return reply.status(422).send({
        success: false,
        error: {
          code: 'UNMARKED_STUDENTS_IN_ROSTER',
          message: `Submission rejected: ${completionValidation.unmarkedCount} student(s) in roster are unmarked. Every enrolled student must be assigned P, A, or OD.`,
          details: { unmarkedStudentIds: completionValidation.unmarkedStudentIds },
        },
      });
    }

    // Calculate official stats (OD strictly counts as Present)
    const stats = aggregateAttendanceStats(records as Array<{ status: RollCallStatus }>);

    const nowIso = new Date().toISOString();
    const sessionId = `sess-${Date.now()}`;

    // Map records with historical membership IDs
    const membershipMap = new Map<string, string>();
    activeRoster.forEach((s) => membershipMap.set(s.id, s.membershipId));

    const dbRecords: DbAttendanceRecord[] = records.map((r, idx) => ({
      id: `rec-${sessionId}-${idx + 1}`,
      sessionId,
      studentId: r.studentId,
      membershipId: membershipMap.get(r.studentId) || `mem-${r.studentId}-${asg.classId}`,
      status: r.status as RollCallStatus,
      remarks: r.remarks,
      markedAt: nowIso,
    }));

    const session = await repository.saveSession({
      id: sessionId,
      classId: asg.classId,
      subjectId: asg.subjectId,
      facultyId: user.id,
      regularFacultyId: asg.staffId,
      isSubstitute: asg.staffId !== user.id,
      periodId,
      sessionDate: todayStr,
      academicStatus: 'SUBMITTED',
      totalStudents: stats.totalStudents,
      presentCount: stats.presentCount,
      absentCount: stats.absentCount,
      odCount: stats.odCount,
      createdAt: nowIso,
      updatedAt: nowIso,
      records: dbRecords,
    });

    if (clientOperationId) {
      await repository.recordSyncOperation({
        id: `sync-${Date.now()}`,
        clientOperationId,
        staffId: user.id,
        entityType: 'ATTENDANCE_SESSION',
        entityId: sessionId,
        status: 'SUCCESS',
        processedAt: nowIso,
      });
    }

    await repository.appendAuditEvent({
      action: 'SUBMIT_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: sessionId,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: {
        classId: asg.classId,
        periodId,
        rate: stats.attendanceRate,
        total: stats.totalStudents,
        present: stats.presentCount,
        absent: stats.absentCount,
        od: stats.odCount,
      },
    });

    return reply.status(201).send({
      success: true,
      data: {
        session,
        attendanceRate: stats.attendanceRate,
        effectivePresentCount: stats.effectivePresentCount,
      },
    });
  });

  // POST /api/v1/attendance/sessions/:id/resubmit
  fastify.post('/sessions/:id/resubmit', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as { id: string };

    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    if (session.facultyId !== user.id && user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Only marking faculty can resubmit this session.' } });
    }

    assertCanTransitionLifecycle(session.academicStatus, 'RESUBMITTED');

    const body = request.body as { records: Array<{ studentId: string; status: RollCallStatus; remarks?: string }> };
    if (!body?.records || body.records.length === 0) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Corrected records required.' } });
    }

    const stats = aggregateAttendanceStats(body.records);
    const nowIso = new Date().toISOString();

    session.academicStatus = 'RESUBMITTED';
    session.rejectionReason = undefined; // Cleared on resubmission
    session.presentCount = stats.presentCount;
    session.absentCount = stats.absentCount;
    session.odCount = stats.odCount;
    session.updatedAt = nowIso;

    if (session.records) {
      for (const rec of body.records) {
        const found = session.records.find((r) => r.studentId === rec.studentId);
        if (found) {
          found.status = rec.status;
          if (rec.remarks !== undefined) found.remarks = rec.remarks;
        }
      }
    }

    const updated = await repository.saveSession(session);

    await repository.appendAuditEvent({
      action: 'RESUBMIT_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { rate: stats.attendanceRate },
    });

    return reply.status(200).send({
      success: true,
      data: { session: updated, message: 'Corrected attendance resubmitted for HOD re-review.' },
    });
  });

  // PATCH /api/v1/attendance/sessions/:id/cc-edit
  fastify.patch('/sessions/:id/cc-edit', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as { id: string };

    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    // Terminal FINAL is permanently immutable
    if (session.academicStatus === 'FINAL') {
      return reply.status(403).send({
        success: false,
        error: { code: 'SESSION_FINAL_IMMUTABLE', message: 'Action Denied: Session is in FINAL status and is permanently locked.' },
      });
    }

    // Scope check: User must be appointed Class Coordinator for this class
    if (!user.isCC || user.ccClassId !== session.classId) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_CC_SCOPE', message: 'Action permitted only for the appointed Class Coordinator of this class.' },
      });
    }

    const parseRes = ccEditSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid edit payload', details: parseRes.error.format() },
      });
    }

    const allowance = await repository.getCCEditAllowance(id);

    try {
      // Evaluate 2-edit limit, batching (multi-student = 1 round), and no-op rules
      const evalResult = evaluateCCBatchEdits(
        allowance.usedEdits,
        parseRes.data.edits as ProposedStudentEdit[],
        allowance.maxEdits
      );

      // Record edits atomically
      await repository.recordCCEdit(id, evalResult.newUsedEdits, evalResult.editsToRecord, user.id);

      // Update session counts
      const statusMap = new Map<string, RollCallStatus>();
      session.records.forEach((r) => statusMap.set(r.studentId, r.status));
      parseRes.data.edits.forEach((e) => statusMap.set(e.studentId, e.toStatus as RollCallStatus));

      const updatedRecordsList = Array.from(statusMap.entries()).map(([_, status]) => ({ status }));
      const newStats = aggregateAttendanceStats(updatedRecordsList);

      session.presentCount = newStats.presentCount;
      session.absentCount = newStats.absentCount;
      session.odCount = newStats.odCount;
      session.updatedAt = new Date().toISOString();

      if (session.records) {
        session.records.forEach((r) => {
          const newStatus = statusMap.get(r.studentId);
          if (newStatus) r.status = newStatus;
        });
      }

      await repository.saveSession(session);

      await repository.appendAuditEvent({
        action: 'CC_EDIT_ATTENDANCE',
        targetType: 'ATTENDANCE_SESSION',
        targetId: id,
        actorId: user.id,
        actorName: user.fullName,
        actorRole: 'CC',
        details: {
          consumedRound: evalResult.consumedRound,
          usedEdits: evalResult.newUsedEdits,
          maxEdits: allowance.maxEdits,
          editsCount: evalResult.editsToRecord.length,
        },
      });

      return reply.status(200).send({
        success: true,
        data: {
          message: evalResult.consumedRound
            ? `Attendance updated successfully (Edit Round ${evalResult.newUsedEdits}/${allowance.maxEdits} consumed).`
            : 'No status changes detected. 0 edit rounds consumed.',
          usedEdits: evalResult.newUsedEdits,
          remainingEdits: allowance.maxEdits - evalResult.newUsedEdits,
          session,
        },
      });
    } catch (err: any) {
      return reply.status(409).send({
        success: false,
        error: { code: 'CC_EDIT_LIMIT_EXCEEDED', message: err.message },
      });
    }
  });

  // POST /api/v1/attendance/sessions/:id/finalize
  fastify.post('/sessions/:id/finalize', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as { id: string };

    const session = await repository.getSessionById(id);
    if (!session) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Session not found.' } });
    }

    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Only HOD or System can lock session to FINAL.' } });
    }

    assertCanTransitionLifecycle(session.academicStatus, 'FINAL');

    session.academicStatus = 'FINAL';
    session.updatedAt = new Date().toISOString();

    const updated = await repository.saveSession(session);

    await repository.appendAuditEvent({
      action: 'FINALIZE_ATTENDANCE',
      targetType: 'ATTENDANCE_SESSION',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { status: 'FINAL' },
    });

    return reply.status(200).send({
      success: true,
      data: { session: updated, message: 'Attendance record permanently finalized and locked.' },
    });
  });
};
