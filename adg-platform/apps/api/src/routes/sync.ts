import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { authenticate } from '../middleware/authenticate'
import { requireRole } from '../middleware/requireRole'
import { createAuditLog } from '../middleware/auditLog'
import { logger } from '../lib/logger'

const syncProducerSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().min(2),
  ihcafeId: z.string().optional(),
  nationalId: z.string().optional(),
  phone: z.string().optional(),
  department: z.string(),
  municipality: z.string(),
  community: z.string().optional(),
  landTenureStatus: z.enum(['FORMAL_TITLE', 'INFORMAL_POSSESSION', 'COOPERATIVE', 'RENTED', 'UNKNOWN']),
  fpicRequired: z.boolean().default(false),
  active: z.boolean().default(true),
  updatedAt: z.string().datetime(),
})

const syncParcelSchema = z.object({
  id: z.string().uuid(),
  producerId: z.string().uuid(),
  geometryType: z.enum(['Point', 'Polygon']),
  geometryGeoJson: z.unknown(),
  areaHa: z.number().optional(),
  department: z.string().optional(),
  municipality: z.string().optional(),
  active: z.boolean().default(true),
  updatedAt: z.string().datetime(),
})

const batchSyncSchema = z.object({
  deviceId: z.string(),
  lastSyncAt: z.string().datetime().optional(),
  producers: z.array(syncProducerSchema).default([]),
  parcels: z.array(syncParcelSchema).default([]),
})

export async function syncRoutes(fastify: FastifyInstance) {
  // POST /sync/batch — offline batch sync from mobile devices
  fastify.post('/sync/batch', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'ADMIN')],
    handler: async (request, reply) => {
      const result = batchSyncSchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({ success: false, error: result.error.flatten() })
      }

      const { deviceId, producers, parcels } = result.data
      const syncResults = {
        producersCreated: 0,
        producersUpdated: 0,
        parcelsCreated: 0,
        parcelsUpdated: 0,
        errors: [] as string[],
      }

      // Upsert producers
      for (const p of producers) {
        try {
          const existing = await prisma.producer.findUnique({ where: { id: p.id } })

          if (existing) {
            // Only update if incoming data is newer
            if (new Date(p.updatedAt) > existing.updatedAt) {
              await prisma.producer.update({
                where: { id: p.id },
                data: {
                  fullName: p.fullName,
                  ihcafeId: p.ihcafeId,
                  nationalId: p.nationalId,
                  phone: p.phone,
                  department: p.department,
                  municipality: p.municipality,
                  community: p.community,
                  landTenureStatus: p.landTenureStatus,
                  fpicRequired: p.fpicRequired,
                  active: p.active,
                },
              })
              syncResults.producersUpdated++
            }
          } else {
            await prisma.producer.create({
              data: {
                id: p.id,
                fullName: p.fullName,
                ihcafeId: p.ihcafeId,
                nationalId: p.nationalId,
                phone: p.phone,
                department: p.department,
                municipality: p.municipality,
                community: p.community,
                landTenureStatus: p.landTenureStatus,
                fpicRequired: p.fpicRequired,
                active: p.active,
                createdById: request.user.id,
              },
            })
            syncResults.producersCreated++
          }

          await createAuditLog({
            userId: request.user.id,
            userEmail: request.user.email,
            userRole: request.user.role,
            action: existing ? 'UPDATE' : 'CREATE',
            entityType: 'Producer',
            entityId: p.id,
            newData: p,
            deviceId,
            ipAddress: request.ip,
            producerId: p.id,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          syncResults.errors.push(`Producer ${p.id}: ${msg}`)
          logger.warn(`Sync error for producer ${p.id}: ${msg}`)
        }
      }

      // Upsert parcels
      for (const parcel of parcels) {
        try {
          const existing = await prisma.parcel.findUnique({ where: { id: parcel.id } })

          if (existing) {
            if (new Date(parcel.updatedAt) > existing.updatedAt) {
              await prisma.parcel.update({
                where: { id: parcel.id },
                data: {
                  geometryType: parcel.geometryType,
                  geometryGeoJson: parcel.geometryGeoJson as object,
                  areaHa: parcel.areaHa,
                  department: parcel.department,
                  municipality: parcel.municipality,
                  active: parcel.active,
                },
              })
              syncResults.parcelsUpdated++
            }
          } else {
            await prisma.parcel.create({
              data: {
                id: parcel.id,
                producerId: parcel.producerId,
                geometryType: parcel.geometryType,
                geometryGeoJson: parcel.geometryGeoJson as object,
                areaHa: parcel.areaHa,
                department: parcel.department,
                municipality: parcel.municipality,
                deforestationChecked: false,
                hasFraudFlags: false,
                active: parcel.active,
              },
            })
            syncResults.parcelsCreated++
          }

          await createAuditLog({
            userId: request.user.id,
            userEmail: request.user.email,
            userRole: request.user.role,
            action: existing ? 'UPDATE' : 'CREATE',
            entityType: 'Parcel',
            entityId: parcel.id,
            newData: parcel,
            deviceId,
            ipAddress: request.ip,
            producerId: parcel.producerId,
            parcelId: parcel.id,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          syncResults.errors.push(`Parcel ${parcel.id}: ${msg}`)
          logger.warn(`Sync error for parcel ${parcel.id}: ${msg}`)
        }
      }

      logger.info(`Sync completed from device ${deviceId}: ${JSON.stringify(syncResults)}`)

      return reply.send({
        success: true,
        data: {
          ...syncResults,
          syncedAt: new Date().toISOString(),
        },
      })
    },
  })

  // GET /sync/delta — pull server changes since lastSyncAt
  fastify.get('/sync/delta', {
    preHandler: [authenticate, requireRole('FIELD_AGENT', 'ADMIN')],
    handler: async (request, reply) => {
      const query = request.query as { since?: string }
      const since = query.since ? new Date(query.since) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

      const [producers, parcels] = await Promise.all([
        prisma.producer.findMany({
          where: { updatedAt: { gte: since } },
          include: { parcels: { select: { id: true } } },
        }),
        prisma.parcel.findMany({
          where: { updatedAt: { gte: since } },
        }),
      ])

      return reply.send({
        success: true,
        data: {
          producers,
          parcels,
          serverTime: new Date().toISOString(),
        },
      })
    },
  })
}
