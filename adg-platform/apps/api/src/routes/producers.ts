import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'
import { createAuditLog } from '../middleware/auditLog'

const producerCreateSchema = z.object({
  fullName: z.string().min(2),
  ihcafeId: z.string().optional(),
  nationalId: z.string().optional(),
  phone: z.string().optional(),
  department: z.string(),
  municipality: z.string(),
  community: z.string().optional(),
  landTenureStatus: z.enum(['FORMAL_TITLE', 'INFORMAL_POSSESSION', 'COOPERATIVE', 'RENTED', 'UNKNOWN']),
  landTitleNumber: z.string().optional(),
  childLaborFree: z.boolean().optional(),
  formalContract: z.boolean().optional(),
  wageCompliant: z.boolean().optional(),
  fpicRequired: z.boolean().default(false),
  fpicCompleted: z.boolean().optional(),
})

const producerUpdateSchema = producerCreateSchema.partial()

export async function producerRoutes(fastify: FastifyInstance) {
  // GET /producers — list with pagination & search
  fastify.get('/producers', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const query = request.query as {
        page?: string
        pageSize?: string
        search?: string
        department?: string
        active?: string
      }

      const page = parseInt(query.page ?? '1', 10)
      const pageSize = Math.min(parseInt(query.pageSize ?? '20', 10), 100)
      const skip = (page - 1) * pageSize

      const where = {
        ...(query.search
          ? {
              OR: [
                { fullName: { contains: query.search, mode: 'insensitive' as const } },
                { ihcafeId: { contains: query.search, mode: 'insensitive' as const } },
                { nationalId: { contains: query.search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
        ...(query.department ? { department: query.department } : {}),
        ...(query.active !== undefined ? { active: query.active === 'true' } : {}),
      }

      const [total, data] = await Promise.all([
        prisma.producer.count({ where }),
        prisma.producer.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          include: { parcels: { select: { id: true, areaHa: true, scoreTotalEudr: true } } },
        }),
      ])

      return reply.send({
        success: true,
        data,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
      })
    },
  })

  // GET /producers/:id
  fastify.get<{ Params: { id: string } }>('/producers/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const producer = await prisma.producer.findUnique({
        where: { id: request.params.id },
        include: {
          parcels: { include: { photos: true } },
          dds: { orderBy: { createdAt: 'desc' } },
          observations: { orderBy: { observedAt: 'desc' }, take: 10 },
        },
      })

      if (!producer) {
        return reply.code(404).send({ success: false, error: 'Producer not found' })
      }

      return reply.send({ success: true, data: producer })
    },
  })

  // POST /producers
  fastify.post('/producers', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = producerCreateSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const producer = await prisma.producer.create({
        data: {
          ...result.data,
          createdById: request.user.id,
        },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'CREATE',
        entityType: 'Producer',
        entityId: producer.id,
        newData: producer,
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
        producerId: producer.id,
      })

      return reply.code(201).send({ success: true, data: producer })
    },
  })

  // PATCH /producers/:id
  fastify.patch<{ Params: { id: string } }>('/producers/:id', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = producerUpdateSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const existing = await prisma.producer.findUnique({ where: { id: request.params.id } })
      if (!existing) {
        return reply.code(404).send({ success: false, error: 'Producer not found' })
      }

      const updated = await prisma.producer.update({
        where: { id: request.params.id },
        data: result.data,
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'UPDATE',
        entityType: 'Producer',
        entityId: updated.id,
        previousData: existing,
        newData: updated,
        ipAddress: request.ip,
        producerId: updated.id,
      })

      return reply.send({ success: true, data: updated })
    },
  })

  // DELETE /producers/:id (soft delete)
  fastify.delete<{ Params: { id: string } }>('/producers/:id', {
    preHandler: [authenticate, requireRole('ADMIN')],
    handler: async (request, reply) => {
      const existing = await prisma.producer.findUnique({ where: { id: request.params.id } })
      if (!existing) {
        return reply.code(404).send({ success: false, error: 'Producer not found' })
      }

      const updated = await prisma.producer.update({
        where: { id: request.params.id },
        data: { active: false },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'DELETE',
        entityType: 'Producer',
        entityId: updated.id,
        previousData: existing,
        newData: { active: false },
        ipAddress: request.ip,
        producerId: updated.id,
      })

      return reply.send({ success: true, message: 'Producer deactivated' })
    },
  })
}
