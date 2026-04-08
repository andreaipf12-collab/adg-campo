import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'
import { createAuditLog } from '../middleware/auditLog'
import { logger } from '../lib/logger'

const ddsGenerateSchema = z.object({
  producerId: z.string().uuid(),
  parcelId: z.string().uuid(),
  commodity: z.enum(['CACAO', 'CAFE']),
  hsCode: z.string().min(4),
})

const ddsApproveSchema = z.object({
  notes: z.string().optional(),
})

const ddsRejectSchema = z.object({
  reason: z.string().min(5),
})

async function getNextDdsSequence(): Promise<string> {
  const year = new Date().getFullYear()
  const count = await prisma.dDS.count({
    where: {
      ddsNumber: { startsWith: `ADG-HN-${year}-` },
    },
  })
  const seq = String(count + 1).padStart(6, '0')
  return `ADG-HN-${year}-${seq}`
}

function determineRiskLevel(score: number): 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' {
  if (score >= 80) return 'NONE'
  if (score >= 60) return 'LOW'
  if (score >= 40) return 'MEDIUM'
  return 'HIGH'
}

export async function ddsRoutes(fastify: FastifyInstance) {
  // GET /dds — list
  fastify.get('/dds', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const query = request.query as {
        status?: string
        producerId?: string
        page?: string
        pageSize?: string
      }

      const page = parseInt(query.page ?? '1', 10)
      const pageSize = Math.min(parseInt(query.pageSize ?? '20', 10), 100)
      const skip = (page - 1) * pageSize

      const where = {
        ...(query.status ? { status: query.status as never } : {}),
        ...(query.producerId ? { producerId: query.producerId } : {}),
      }

      const [total, data] = await Promise.all([
        prisma.dDS.count({ where }),
        prisma.dDS.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          include: {
            producer: { select: { fullName: true, department: true, municipality: true } },
            parcel: { select: { id: true, areaHa: true, scoreTotalEudr: true } },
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

  // GET /dds/:id
  fastify.get<{ Params: { id: string } }>('/dds/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const dds = await prisma.dDS.findUnique({
        where: { id: request.params.id },
        include: {
          producer: true,
          parcel: { include: { photos: true } },
        },
      })

      if (!dds) {
        return reply.code(404).send({ success: false, error: 'DDS not found' })
      }

      return reply.send({ success: true, data: dds })
    },
  })

  // POST /dds/generate — generate a new DDS
  fastify.post('/dds/generate', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = ddsGenerateSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const producer = await prisma.producer.findUnique({ where: { id: result.data.producerId } })
      if (!producer) {
        return reply.code(404).send({ success: false, error: 'Producer not found' })
      }

      const parcel = await prisma.parcel.findUnique({
        where: { id: result.data.parcelId },
        include: { photos: { select: { id: true } } },
      })
      if (!parcel) {
        return reply.code(404).send({ success: false, error: 'Parcel not found' })
      }

      if (!parcel.deforestationChecked) {
        return reply.code(422).send({
          success: false,
          error: 'Parcel must have a completed geo-check before generating a DDS',
        })
      }

      const score = parcel.scoreTotalEudr ?? 0
      const riskLevel = determineRiskLevel(score)
      const ddsNumber = await getNextDdsSequence()

      const expiresAt = new Date()
      expiresAt.setFullYear(expiresAt.getFullYear() + 1)

      const dds = await prisma.dDS.create({
        data: {
          ddsNumber,
          producerId: producer.id,
          parcelId: parcel.id,
          commodity: result.data.commodity,
          hsCode: result.data.hsCode,
          countryOfProduction: 'HN',
          countryRiskClass: 'STANDARD',
          eudrScoreAtGeneration: score,
          riskLevelAtGeneration: riskLevel,
          status: 'PENDING_REVIEW',
          generatedAt: new Date(),
          expiresAt,
        },
        include: { producer: true, parcel: true },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'GENERATE_DDS',
        entityType: 'DDS',
        entityId: dds.id,
        newData: { ddsNumber, score, riskLevel },
        ipAddress: request.ip,
        producerId: producer.id,
        parcelId: parcel.id,
        ddsId: dds.id,
      })

      logger.info(`DDS generated: ${ddsNumber} by ${request.user.email}`)

      return reply.code(201).send({ success: true, data: dds })
    },
  })

  // POST /dds/:id/approve
  fastify.post<{ Params: { id: string } }>('/dds/:id/approve', {
    preHandler: [authenticate, requireRole('REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = ddsApproveSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const dds = await prisma.dDS.findUnique({ where: { id: request.params.id } })
      if (!dds) {
        return reply.code(404).send({ success: false, error: 'DDS not found' })
      }

      if (dds.status !== 'PENDING_REVIEW') {
        return reply.code(422).send({
          success: false,
          error: `Cannot approve DDS with status: ${dds.status}`,
        })
      }

      const updated = await prisma.dDS.update({
        where: { id: request.params.id },
        data: {
          status: 'APPROVED',
          approvedAt: new Date(),
          approvedBy: request.user.id,
        },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'APPROVE_DDS',
        entityType: 'DDS',
        entityId: dds.id,
        previousData: { status: dds.status },
        newData: { status: 'APPROVED', notes: result.data.notes },
        ipAddress: request.ip,
        producerId: dds.producerId,
        parcelId: dds.parcelId,
        ddsId: dds.id,
      })

      logger.info(`DDS approved: ${dds.ddsNumber} by ${request.user.email}`)

      return reply.send({ success: true, data: updated })
    },
  })

  // POST /dds/:id/reject
  fastify.post<{ Params: { id: string } }>('/dds/:id/reject', {
    preHandler: [authenticate, requireRole('REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = ddsRejectSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const dds = await prisma.dDS.findUnique({ where: { id: request.params.id } })
      if (!dds) {
        return reply.code(404).send({ success: false, error: 'DDS not found' })
      }

      if (dds.status !== 'PENDING_REVIEW') {
        return reply.code(422).send({
          success: false,
          error: `Cannot reject DDS with status: ${dds.status}`,
        })
      }

      const updated = await prisma.dDS.update({
        where: { id: request.params.id },
        data: {
          status: 'REJECTED',
          rejectedAt: new Date(),
          rejectedReason: result.data.reason,
        },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'UPDATE',
        entityType: 'DDS',
        entityId: dds.id,
        previousData: { status: dds.status },
        newData: { status: 'REJECTED', reason: result.data.reason },
        ipAddress: request.ip,
        producerId: dds.producerId,
        parcelId: dds.parcelId,
        ddsId: dds.id,
      })

      return reply.send({ success: true, data: updated })
    },
  })

  // PATCH /dds/:id/importer-outcome — bank/importer records outcome
  fastify.patch<{ Params: { id: string } }>('/dds/:id/importer-outcome', {
    preHandler: [authenticate, requireRole('ADMIN', 'IMPORTER_VIEWER', 'BANK_VIEWER')],
    handler: async (request, reply) => {
      const schema = z.object({
        importerOutcome: z.string(),
        importerOutcomeNote: z.string().optional(),
      })

      const result = schema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const dds = await prisma.dDS.findUnique({ where: { id: request.params.id } })
      if (!dds) {
        return reply.code(404).send({ success: false, error: 'DDS not found' })
      }

      const updated = await prisma.dDS.update({
        where: { id: request.params.id },
        data: {
          importerOutcome: result.data.importerOutcome,
          importerOutcomeDate: new Date(),
          importerOutcomeNote: result.data.importerOutcomeNote,
        },
      })

      return reply.send({ success: true, data: updated })
    },
  })
}
