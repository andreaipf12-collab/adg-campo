import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'
import { createAuditLog } from '../middleware/auditLog'

const geoJsonPointSchema = z.object({
  type: z.literal('Point'),
  coordinates: z.tuple([z.number(), z.number()]),
})

const geoJsonPolygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
})

const geoJsonSchema = z.union([geoJsonPointSchema, geoJsonPolygonSchema])

const parcelCreateSchema = z.object({
  producerId: z.string().uuid(),
  geometryType: z.enum(['Point', 'Polygon']),
  geometryGeoJson: geoJsonSchema,
  areaHa: z.number().positive().optional(),
  department: z.string().optional(),
  municipality: z.string().optional(),
  agroforestrySystem: z.boolean().optional(),
  shadeCoverPct: z.number().min(0).max(100).optional(),
})

const geoCheckSchema = z.object({
  deforestationRisk: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH']),
  gfwForestLossHa: z.number().optional(),
  gfwRawResponse: z.unknown().optional(),
  ndviValue: z.number().optional(),
  ndviImageDate: z.string().optional(),
  ndviCropConsistent: z.boolean().optional(),
  intersectsProtectedArea: z.boolean().optional(),
  protectedAreaName: z.string().optional(),
  withinHonduras: z.boolean().optional(),
})

function computeEudrScore(params: {
  deforestationRisk: string
  landTenureStatus?: string
  photoCount: number
  ndviCropConsistent?: boolean | null
  hasFraudFlags: boolean
}) {
  const scoreGfw =
    params.deforestationRisk === 'NONE'
      ? 30
      : params.deforestationRisk === 'LOW'
      ? 20
      : params.deforestationRisk === 'MEDIUM'
      ? 10
      : 0

  const scoreLegal =
    params.landTenureStatus === 'FORMAL_TITLE'
      ? 25
      : params.landTenureStatus === 'COOPERATIVE' || params.landTenureStatus === 'RENTED'
      ? 15
      : 0

  const scorePhoto = params.photoCount >= 3 ? 20 : params.photoCount >= 1 ? 10 : 0
  const scoreNdvi = params.ndviCropConsistent ? 15 : 0
  const scoreNoFraud = params.hasFraudFlags ? 0 : 10

  return { scoreGfw, scoreLegal, scorePhoto, scoreNdvi, scoreNoFraud, total: scoreGfw + scoreLegal + scorePhoto + scoreNdvi + scoreNoFraud }
}

export async function parcelRoutes(fastify: FastifyInstance) {
  // GET /parcels — list
  fastify.get('/parcels', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const query = request.query as { producerId?: string; page?: string; pageSize?: string }
      const page = parseInt(query.page ?? '1', 10)
      const pageSize = Math.min(parseInt(query.pageSize ?? '20', 10), 100)
      const skip = (page - 1) * pageSize

      const where = query.producerId ? { producerId: query.producerId, active: true } : { active: true }

      const [total, data] = await Promise.all([
        prisma.parcel.count({ where }),
        prisma.parcel.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          include: { photos: { select: { id: true, filename: true, capturedAt: true } } },
        }),
      ])

      return reply.send({
        success: true,
        data,
        pagination: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
      })
    },
  })

  // GET /parcels/:id
  fastify.get<{ Params: { id: string } }>('/parcels/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const parcel = await prisma.parcel.findUnique({
        where: { id: request.params.id },
        include: {
          producer: true,
          photos: true,
          dds: { orderBy: { createdAt: 'desc' } },
        },
      })

      if (!parcel) {
        return reply.code(404).send({ success: false, error: 'Parcel not found' })
      }

      return reply.send({ success: true, data: parcel })
    },
  })

  // POST /parcels
  fastify.post('/parcels', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = parcelCreateSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const producer = await prisma.producer.findUnique({ where: { id: result.data.producerId } })
      if (!producer) {
        return reply.code(404).send({ success: false, error: 'Producer not found' })
      }

      const parcel = await prisma.parcel.create({
        data: {
          producerId: result.data.producerId,
          geometryType: result.data.geometryType,
          geometryGeoJson: result.data.geometryGeoJson as object,
          areaHa: result.data.areaHa,
          department: result.data.department ?? producer.department,
          municipality: result.data.municipality ?? producer.municipality,
          agroforestrySystem: result.data.agroforestrySystem,
          shadeCoverPct: result.data.shadeCoverPct,
          deforestationChecked: false,
          hasFraudFlags: false,
          active: true,
        },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'CREATE',
        entityType: 'Parcel',
        entityId: parcel.id,
        newData: parcel,
        ipAddress: request.ip,
        producerId: producer.id,
        parcelId: parcel.id,
      })

      return reply.code(201).send({ success: true, data: parcel })
    },
  })

  // POST /parcels/:id/geo-check — trigger/update geo compliance check
  fastify.post<{ Params: { id: string } }>('/parcels/:id/geo-check', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const result = geoCheckSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const parcel = await prisma.parcel.findUnique({
        where: { id: request.params.id },
        include: {
          producer: { select: { landTenureStatus: true } },
          photos: { select: { id: true } },
        },
      })

      if (!parcel) {
        return reply.code(404).send({ success: false, error: 'Parcel not found' })
      }

      const scores = computeEudrScore({
        deforestationRisk: result.data.deforestationRisk,
        landTenureStatus: parcel.producer.landTenureStatus,
        photoCount: parcel.photos.length,
        ndviCropConsistent: result.data.ndviCropConsistent,
        hasFraudFlags: parcel.hasFraudFlags,
      })

      const updated = await prisma.parcel.update({
        where: { id: request.params.id },
        data: {
          deforestationChecked: true,
          deforestationRisk: result.data.deforestationRisk,
          gfwCheckDate: new Date(),
          gfwForestLossHa: result.data.gfwForestLossHa,
          gfwRawResponse: result.data.gfwRawResponse as object | undefined,
          ndviValue: result.data.ndviValue,
          ndviImageDate: result.data.ndviImageDate ? new Date(result.data.ndviImageDate) : undefined,
          ndviCropConsistent: result.data.ndviCropConsistent,
          intersectsProtectedArea: result.data.intersectsProtectedArea,
          protectedAreaName: result.data.protectedAreaName,
          withinHonduras: result.data.withinHonduras,
          scoreGfw: scores.scoreGfw,
          scoreLegal: scores.scoreLegal,
          scorePhoto: scores.scorePhoto,
          scoreNdvi: scores.scoreNdvi,
          scoreNoFraud: scores.scoreNoFraud,
          scoreTotalEudr: scores.total,
        },
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'GEO_CHECK',
        entityType: 'Parcel',
        entityId: parcel.id,
        newData: { ...result.data, scores },
        ipAddress: request.ip,
        producerId: parcel.producerId,
        parcelId: parcel.id,
      })

      return reply.send({ success: true, data: updated })
    },
  })

  // PATCH /parcels/:id
  fastify.patch<{ Params: { id: string } }>('/parcels/:id', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'REVIEWER', 'ADMIN')],
    handler: async (request, reply) => {
      const existing = await prisma.parcel.findUnique({ where: { id: request.params.id } })
      if (!existing) {
        return reply.code(404).send({ success: false, error: 'Parcel not found' })
      }

      const updated = await prisma.parcel.update({
        where: { id: request.params.id },
        data: request.body as object,
      })

      await createAuditLog({
        userId: request.user.id,
        userEmail: request.user.email,
        userRole: request.user.role,
        action: 'UPDATE',
        entityType: 'Parcel',
        entityId: updated.id,
        previousData: existing,
        newData: updated,
        ipAddress: request.ip,
        producerId: updated.producerId,
        parcelId: updated.id,
      })

      return reply.send({ success: true, data: updated })
    },
  })
}
