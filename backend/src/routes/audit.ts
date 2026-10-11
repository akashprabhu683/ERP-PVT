/**
 * =============================================================================
 * AUDIT TRAIL QUERY ROUTES (/api/v1/audit)
 * Read-only historical audit log access for authorized roles.
 * =============================================================================
 */

import { FastifyPluginAsync } from 'fastify';
import { repository } from '../storage/dbRepository';
import { authenticateToken } from '../middleware/auth';
import { requireApprovedMembership } from '../middleware/scope';

export const auditRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticateToken);
  fastify.addHook('preHandler', requireApprovedMembership);

  // GET /api/v1/audit/events
  fastify.get('/events', async (request, reply) => {
    const user = request.user!;
    const { limit, action, targetType } = request.query as {
      limit?: string;
      action?: string;
      targetType?: string;
    };

    // Only HOD and Principal can access full audit trail
    if (user.role !== 'HOD' && user.role !== 'PRINCIPAL') {
      return reply.status(403).send({
        success: false,
        error: {
          code: 'FORBIDDEN_AUDIT_ACCESS',
          message: 'Audit trail access is restricted to HOD and Principal accounts.',
        },
      });
    }

    const maxLimit = Math.min(parseInt(limit || '100', 10) || 100, 500);
    let events = await repository.listAuditEvents(maxLimit);

    // Optional filtering
    if (action) {
      events = events.filter((e) => e.action === action);
    }
    if (targetType) {
      events = events.filter((e) => e.targetType === targetType);
    }

    return reply.status(200).send({
      success: true,
      data: {
        events,
        count: events.length,
      },
    });
  });
};
