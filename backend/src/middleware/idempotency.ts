/**
 * =============================================================================
 * IDEMPOTENCY MIDDLEWARE
 * Prevents duplicate submissions and replays cached results on retry.
 * =============================================================================
 */

import { FastifyRequest, FastifyReply } from 'fastify';
import { repository } from '../storage/dbRepository';

export const handleIdempotency = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  const idempotencyKey = (request.headers['x-idempotency-key'] as string) || (request.body as any)?.clientOperationId;
  if (!idempotencyKey) return;

  const existing = await repository.getSyncOperation(idempotencyKey);
  if (existing) {
    if (existing.status === 'SUCCESS') {
      reply.status(200).send({
        success: true,
        data: {
          idempotentReplay: true,
          entityId: existing.entityId,
          entityType: existing.entityType,
        },
        metadata: {
          idempotencyKey,
          processedAt: existing.processedAt,
        },
      });
      return;
    }
  }
};
