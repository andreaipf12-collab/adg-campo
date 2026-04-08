import { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma'

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/health', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return reply.send({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '0.1.0',
        db: 'connected',
      })
    } catch {
      return reply.code(503).send({
        status: 'error',
        timestamp: new Date().toISOString(),
        db: 'disconnected',
      })
    }
  })
}
