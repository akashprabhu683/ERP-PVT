/**
 * =============================================================================
 * DEPARTMENT REFERENCE ROUTES (/api/v1/departments)
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership } from '../middleware/scope';

export const departmentRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);

  // GET /api/v1/departments
  fastify.get('/', async (_request, reply) => {
    const list = await repository.listDepartments();
    return reply.status(200).send({
      success: true,
      data: { departments: list },
    });
  });

  // GET /api/v1/departments/:id
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const dept = await repository.getDepartmentById(id);
    if (!dept) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Department not found.' } });
    }
    return reply.status(200).send({ success: true, data: { department: dept } });
  });
};
