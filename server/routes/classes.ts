/**
 * =============================================================================
 * ACADEMIC CLASSES & ROSTER ROUTES (/api/v1/classes)
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { repository } from '../storage/repository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership, blockPrincipalMutations } from '../middleware/scope';

const coordinatorSchema = z.object({
  facultyId: z.string().min(1, 'Faculty ID is required'),
});

export const classRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);

  // GET /api/v1/classes
  fastify.get('/', async (request, reply) => {
    const { departmentId } = request.query as { departmentId?: string };
    const classes = await repository.listClasses(departmentId);
    return reply.status(200).send({
      success: true,
      data: { classes },
    });
  });

  // GET /api/v1/classes/:id/roster
  fastify.get('/:id/roster', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { date } = request.query as { date?: string };
    const cls = await repository.getClassById(id);
    if (!cls) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Class not found.' } });
    }

    const roster = await repository.getActiveRosterForClass(id, date);
    return reply.status(200).send({
      success: true,
      data: {
        classId: id,
        classLabel: cls.label,
        totalEnrolled: roster.length,
        students: roster,
      },
    });
  });

  // POST /api/v1/classes/:id/coordinator
  fastify.post('/:id/coordinator', { preHandler: [blockPrincipalMutations] }, async (request, reply) => {
    const user = request.user!;
    if (user.role !== 'HOD') {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_HOD_SCOPE', message: 'Only Department HOD can assign Class Coordinators.' },
      });
    }

    const { id } = request.params as { id: string };
    const cls = await repository.getClassById(id);
    if (!cls) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Class not found.' } });
    }

    if (cls.departmentId !== user.homeDepartmentId) {
      return reply.status(403).send({
        success: false,
        error: { code: 'DEPARTMENT_MISMATCH', message: 'You can only assign CC for classes in your own department.' },
      });
    }

    const parseRes = coordinatorSchema.safeParse(request.body);
    if (!parseRes.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid payload', details: parseRes.error.format() },
      });
    }

    const targetFaculty = await repository.findStaffById(parseRes.data.facultyId);
    if (!targetFaculty) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Faculty not found.' } });
    }

    const updated = await repository.updateStaff(targetFaculty.id, {
      isCC: true,
      ccClassId: id,
    });

    await repository.appendAuditEvent({
      action: 'ASSIGN_CC',
      targetType: 'ACADEMIC_CLASS',
      targetId: id,
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      details: { classLabel: cls.label, facultyName: updated.fullName, facultyStaffId: updated.staffId },
    });

    return reply.status(200).send({
      success: true,
      data: { message: `Appointed ${updated.fullName} as Class Coordinator for ${cls.label}.`, faculty: updated },
    });
  });
};
