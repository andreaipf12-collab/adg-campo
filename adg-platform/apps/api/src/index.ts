import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import multipart from '@fastify/multipart'

import { healthRoutes } from './routes/health'
import { authRoutes } from './routes/auth'
import { producerRoutes } from './routes/producers'
import { parcelRoutes } from './routes/parcels'
import { observationRoutes } from './routes/observations'
import { ddsRoutes } from './routes/dds'
import { auditRoutes } from './routes/audit'
import { syncRoutes } from './routes/sync'
import { logger } from './lib/logger'

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
})

async function buildApp() {
  // ── Plugins ────────────────────────────────────────────────────
  await fastify.register(cors, {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  })

  await fastify.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'insecure-dev-secret-change-in-production-32ch',
  })

  await fastify.register(multipart, {
    limits: {
      fileSize: 20 * 1024 * 1024, // 20 MB per file
      files: 10,
    },
  })

  // ── Routes ─────────────────────────────────────────────────────
  await fastify.register(healthRoutes)
  await fastify.register(authRoutes)
  await fastify.register(producerRoutes)
  await fastify.register(parcelRoutes)
  await fastify.register(observationRoutes)
  await fastify.register(ddsRoutes)
  await fastify.register(auditRoutes)
  await fastify.register(syncRoutes)

  // Global error handler
  fastify.setErrorHandler((error, _request, reply) => {
    logger.error('Unhandled error', { error: error.message, stack: error.stack })
    reply.code(error.statusCode ?? 500).send({
      success: false,
      error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
    })
  })

  return fastify
}

async function main() {
  const app = await buildApp()
  const port = parseInt(process.env.API_PORT ?? '3001', 10)
  const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1'

  try {
    await app.listen({ port, host })
    logger.info(`ADG API listening on http://${host}:${port}`)
  } catch (err) {
    logger.error('Failed to start server', { err })
    process.exit(1)
  }
}

main()
