import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'

const observationCreateSchema = z.object({
  producerId: z.string().uuid(),
  parcelId: z.string().uuid().optional(),
  type: z.enum(['FIELD_VISIT', 'DOCUMENT_CHECK', 'INTERVIEW']),
  observedAt: z.string().datetime(),
  notes: z.string().optional(),
  attachmentKeys: z.array(z.string()).optional(),
})

export async function observationRoutes(fastify: FastifyInstance) {
  // GET /observations
  fastify.get('/observations', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const query = request.query as {
        producerId?: string
        parcelId?: string
        page?: string
        pageSize?: string
      }

      const page = parseInt(query.page ?? '1', 10)
      const pageSize = Math.min(parseInt(query.pageSize ?? '20', 10), 100)
      const skip = (page - 1) * pageSize

      const where = {
        ...(query.producerId ? { producerId: query.producerId } : {}),
        ...(query.parcelId ? { parcelId: query.parcelId } : {}),
      }

      const [total, data] = await Promise.all([
        prisma.observation.count({ where }),
        prisma.observation.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { observedAt: 'desc' },
          include: {
            producer: { select: { fullName: true } },
            parcel: { select: { id: true, areaHa: true } },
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

  // GET /observations/:id
  fastify.get<{ Params: { id: string } }>('/observations/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const obs = await prisma.observation.findUnique({
        where: { id: request.params.id },
        include: {
          producer: true,
          parcel: true,
        },
      })

      if (!obs) {
        return reply.code(404).send({ success: false, error: 'Observation not found' })
      }

      return reply.send({ success: true, data: obs })
    },
  })

  // POST /observations
  fastify.post('/observations', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = observationCreateSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const obs = await prisma.observation.create({
        data: {
          producerId: result.data.producerId,
          parcelId: result.data.parcelId,
          type: result.data.type,
          observedAt: new Date(result.data.observedAt),
          observedBy: request.user.email,
          notes: result.data.notes,
          attachmentKeys: result.data.attachmentKeys ?? [],
        },
      })

      return reply.code(201).send({ success: true, data: obs })
    },
  })

  // PATCH /observations/:id
  fastify.patch<{ Params: { id: string } }>('/observations/:id', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const existing = await prisma.observation.findUnique({ where: { id: request.params.id } })
      if (!existing) {
        return reply.code(404).send({ success: false, error: 'Observation not found' })
      }

      const updated = await prisma.observation.update({
        where: { id: request.params.id },
        data: request.body as object,
      })

      return reply.send({ success: true, data: updated })
    },
  })

  // DELETE /observations/:id
  fastify.delete<{ Params: { id: string } }>('/observations/:id', {
    preHandler: [authenticate, requireRole('ADMIN', 'REVIEWER')],
    handler: async (request, reply) => {
      const existing = await prisma.observation.findUnique({ where: { id: request.params.id } })
      if (!existing) {
        return reply.code(404).send({ success: false, error: 'Observation not found' })
      }

      await prisma.observation.delete({ where: { id: request.params.id } })

      return reply.send({ success: true, message: 'Observation deleted' })
    },
  })
}
