/**
 * =============================================================================
 * CAMPUS ERP: ATTENDANCE MANAGEMENT SYSTEM — BACKEND SERVER
 * Fastify Modular Monolith Entry Point
 * =============================================================================
 */

import Fastify, { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env';

// Route Plugins
import { authRoutes } from './routes/auth';
import { departmentRoutes } from './routes/departments';
import { classRoutes } from './routes/classes';
import { attendanceRoutes } from './routes/attendance';
import { reviewRoutes } from './routes/reviews';
import { membershipRoutes } from './routes/memberships';
import { transferRoutes } from './routes/transfers';
import { substitutionRoutes } from './routes/substitutions';
import { auditRoutes } from './routes/audit';

// Repository (with automatic in-memory fallback if PostgreSQL is unavailable)
import { repository, isUsingInMemoryFallback, activateInMemoryFallback } from './storage/dbRepository';
import { prisma } from './db/prisma';

const buildServer = async () => {
  const fastify = Fastify({
    logger: env.NODE_ENV === 'test' ? false : {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  // Support empty JSON bodies without FST_ERR_CTP_EMPTY_JSON_BODY error
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body: string, done) => {
    if (!body || body.trim() === '') {
      done(null, {});
      return;
    }
    try {
      done(null, JSON.parse(body));
    } catch (err: any) {
      err.statusCode = 400;
      done(err, undefined);
    }
  });

  // ---------------------------------------------------------------------------
  // CORS Configuration
  // ---------------------------------------------------------------------------
  await fastify.register(cors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key'],
    credentials: true,
  });

  // ---------------------------------------------------------------------------
  // Rate Limiting
  // ---------------------------------------------------------------------------
  await fastify.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    errorResponseBuilder: () => ({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please wait before retrying.',
      },
    }),
  });

  // ---------------------------------------------------------------------------
  // Global Error Handler
  // ---------------------------------------------------------------------------
  fastify.setErrorHandler((error: FastifyError, _request: FastifyRequest, reply: FastifyReply) => {
    const statusCode = error.statusCode || 500;

    // Domain validation errors thrown by our services
    if (error.message && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        success: false,
        error: {
          code: error.code || 'BAD_REQUEST',
          message: error.message,
        },
      });
    }

    // Uncaught lifecycle/domain errors (thrown as plain Error)
    if (!error.statusCode && error.message) {
      const isDomainError =
        error.message.includes('lifecycle') ||
        error.message.includes('immutable') ||
        error.message.includes('edit limit') ||
        error.message.includes('Denied');

      if (isDomainError) {
        return reply.status(409).send({
          success: false,
          error: {
            code: 'DOMAIN_CONFLICT',
            message: error.message,
          },
        });
      }
    }

    // Internal server error (500)
    fastify.log.error(error);
    return reply.status(500).send({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message:
          env.NODE_ENV === 'production'
            ? 'An unexpected error occurred. Please try again later.'
            : error.message,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Health Check
  // ---------------------------------------------------------------------------
  fastify.get('/api/health', async (_request, reply) => {
    return reply.status(200).send({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
        version: '1.0.0',
        uptime: process.uptime(),
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Development-Only: Reset endpoint for automated test suites
  // ---------------------------------------------------------------------------
  if (env.NODE_ENV !== 'production') {
    fastify.post('/api/dev/reset', async (_request, reply) => {
      await repository.resetDevTestState();
      return reply.status(200).send({
        success: true,
        data: { message: 'Development test state reset successfully.' },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // API v1 Route Registration
  // ---------------------------------------------------------------------------
  await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
  await fastify.register(departmentRoutes, { prefix: '/api/v1/departments' });
  await fastify.register(classRoutes, { prefix: '/api/v1/classes' });
  await fastify.register(attendanceRoutes, { prefix: '/api/v1/attendance' });
  await fastify.register(reviewRoutes, { prefix: '/api/v1/reviews' });
  await fastify.register(membershipRoutes, { prefix: '/api/v1/memberships' });
  await fastify.register(transferRoutes, { prefix: '/api/v1/transfers' });
  await fastify.register(substitutionRoutes, { prefix: '/api/v1/substitutions' });
  await fastify.register(auditRoutes, { prefix: '/api/v1/audit' });

  return fastify;
};

// ---------------------------------------------------------------------------
// Server Start
// ---------------------------------------------------------------------------
const start = async () => {
  try {
    // Upfront DB connectivity check: detect invalid credentials/missing DB and activate in-memory fallback
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (dbErr: any) {
      activateInMemoryFallback(dbErr?.message?.split('\n')[0]);
    }

    const server = await buildServer();

    await server.listen({ port: env.PORT, host: env.HOST });

    const seedLabel = isUsingInMemoryFallback()
      ? 'Loaded (In-Memory Fallback)'
      : 'Loaded (PostgreSQL)';

    server.log.info(`
╔═══════════════════════════════════════════════════════════╗
║  Campus ERP: Attendance Management System                ║
║  Backend Server v1.0.0                                   ║
║  Environment: ${env.NODE_ENV.padEnd(42)}║
║  Listening:   http://${env.HOST}:${env.PORT}${' '.repeat(Math.max(0, 36 - `http://${env.HOST}:${env.PORT}`.length))}║
║  Timezone:    ${env.TIMEZONE.padEnd(42)}║
║  Seed Data:   ${seedLabel.padEnd(42)}║
╚═══════════════════════════════════════════════════════════╝
    `);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

export { buildServer };
start();
