import { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'

export async function auditRoutes(fastify: FastifyInstance) {
  // GET /audit — paginated audit trail (ADMIN only)
  fastify.get('/audit', {
    preHandler: [authenticate, requireRole('ADMIN')],
    handler: async (request, reply) => {
      const query = request.query as {
        page?: string
        pageSize?: string
        userId?: string
        entityType?: string
        action?: string
        producerId?: string
        parcelId?: string
        ddsId?: string
        from?: string
        to?: string
      }

      const page = parseInt(query.page ?? '1', 10)
      const pageSize = Math.min(parseInt(query.pageSize ?? '50', 10), 200)
      const skip = (page - 1) * pageSize

      const where = {
        ...(query.userId ? { userId: query.userId } : {}),
        ...(query.entityType ? { entityType: query.entityType as never } : {}),
        ...(query.action ? { action: query.action as never } : {}),
        ...(query.producerId ? { producerId: query.producerId } : {}),
        ...(query.parcelId ? { parcelId: query.parcelId } : {}),
        ...(query.ddsId ? { ddsId: query.ddsId } : {}),
        ...(query.from || query.to
          ? {
              createdAt: {
                ...(query.from ? { gte: new Date(query.from) } : {}),
                ...(query.to ? { lte: new Date(query.to) } : {}),
              },
            }
          : {}),
      }

      const [total, data] = await Promise.all([
        prisma.auditLog.count({ where }),
        prisma.auditLog.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { name: true, email: true } },
          },
        }),
      ])

      return reply.send({
        success: true,
        data,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
      })
    },
  })

  // GET /audit/:id — single audit log entry
  fastify.get<{ Params: { id: string } }>('/audit/:id', {
    preHandler: [authenticate, requireRole('ADMIN')],
    handler: async (request, reply) => {
      const log = await prisma.auditLog.findUnique({
        where: { id: request.params.id },
        include: { user: { select: { name: true, email: true } } },
      })

      if (!log) {
        return reply.code(404).send({ success: false, error: 'Audit log not found' })
      }

      return reply.send({ success: true, data: log })
    },
  })

  // GET /audit/entity/:entityType/:entityId — audit trail for a specific entity
  fastify.get<{ Params: { entityType: string; entityId: string } }>(
    '/audit/entity/:entityType/:entityId',
    {
      preHandler: [authenticate, requireRole('ADMIN', 'REVIEWER')],
      handler: async (request, reply) => {
        const { entityType, entityId } = request.params

        const logs = await prisma.auditLog.findMany({
          where: {
            entityType: entityType as never,
            entityId,
          },
          orderBy: { createdAt: 'desc' },
          take: 100,
          include: { user: { select: { name: true, email: true } } },
        })

        return reply.send({ success: true, data: logs })
      },
    }
  )
}
