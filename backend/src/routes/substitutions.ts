/**
 * =============================================================================
 * FACULTY SUBSTITUTION & AVAILABILITY ROUTES (/api/v1/substitutions)
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';

const availabilitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  type: z.enum(['AVAILABLE', 'FULL_DAY_UNAVAILABLE', 'PERIODS_UNAVAILABLE']),
  unavailablePeriods: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const assignSubSchema = z.object({
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodId: z.enum(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']),
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  regularFacultyId: z.string().min(1),
  substituteFacultyId: z.string().min(1),
  notes: z.string().optional(),
});

export const substitutionRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);

  // GET /api/v1/substitutions
  fastify.get('/', async (request, reply) => {
    const { date } = request.query as { date?: string };
    const list = await repository.listSubstitutions(date);
    return reply.status(200).send({ success: true, data: { substitutions: list } });
  });

  // POST /api/v1/substitutions/assign
  fastify.post('/assign', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN_HOD', message: 'Only HOD can assign substitutes.' } });
    }

    const parseRes = assignSubSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid payload', details: parseRes.error.format() },
      });
    }

    const data = parseRes.data;

    // Conflict detection: Check if substitute faculty is marked unavailable or already teaching
    const avail = await repository.getFacultyAvailability(data.substituteFacultyId, data.sessionDate);
    let hasConflictWarning = false;
    let conflictReason: string | undefined;

    if (avail && avail.type !== 'AVAILABLE') {
      if (avail.type === 'FULL_DAY_UNAVAILABLE' || avail.unavailablePeriods.includes(data.periodId)) {
        hasConflictWarning = true;
        conflictReason = 'Substitute faculty has self-reported leave/unavailability for this period.';
      }
    }

    const subId = `sub-${Date.now()}`;
    const subRecord = await repository.createSubstitution({
      id: subId,
      sessionDate: data.sessionDate,
      periodId: data.periodId,
      classId: data.classId,
      subjectId: data.subjectId,
      regularFacultyId: data.regularFacultyId,
      substituteFacultyId: data.substituteFacultyId,
      coverageStatus: 'ASSIGNED',
      assignedBy: user.id,
      assignedAt: new Date().toISOString(),
      notes: data.notes,
      hasConflictWarning,
      conflictReason,
    });

    await repository.appendAuditEvent({
      action: 'ASSIGN_SUBSTITUTE',
      targetType: 'FACULTY_SUBSTITUTION',
      targetId: subId,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: {
        classId: data.classId,
        periodId: data.periodId,
        regularFacultyId: data.regularFacultyId,
        substituteFacultyId: data.substituteFacultyId,
        hasConflictWarning,
      },
    });

    return reply.status(201).send({
      success: true,
      data: {
        substitution: subRecord,
        warning: hasConflictWarning ? conflictReason : undefined,
        message: 'Substitute faculty assigned successfully.',
      },
    });
  });

  // GET /api/v1/substitutions/availability
  fastify.get('/availability', async (request, reply) => {
    const { facultyId, date } = request.query as { facultyId?: string; date?: string };
    const targetFacultyId = facultyId || request.user!.id;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const avail = await repository.getFacultyAvailability(targetFacultyId, targetDate);
    return reply.status(200).send({
      success: true,
      data: {
        availability: avail || {
          staffId: targetFacultyId,
          date: targetDate,
          type: 'AVAILABLE',
          unavailablePeriods: [],
        },
      },
    });
  });

  // POST /api/v1/substitutions/availability
  fastify.post('/availability', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    const parseRes = availabilitySchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid availability payload', details: parseRes.error.format() },
      });
    }

    const data = parseRes.data;
    const record = await repository.setFacultyAvailability({
      id: `avail-${user.id}-${data.date}`,
      staffId: user.id,
      date: data.date,
      type: data.type,
      unavailablePeriods: data.unavailablePeriods,
      notes: data.notes,
      updatedAt: new Date().toISOString(),
    });

    return reply.status(200).send({
      success: true,
      data: { availability: record, message: 'Faculty availability updated.' },
    });
  });
};
