import { createHash } from 'crypto'
import { prisma } from '../lib/prisma'
import { AuditAction, EntityType } from '@prisma/client'

interface AuditLogParams {
  userId?: string
  userEmail?: string
  userRole?: string
  action: AuditAction
  entityType: EntityType
  entityId: string
  previousData?: unknown
  newData?: unknown
  ipAddress?: string
  deviceId?: string
  userAgent?: string
  producerId?: string
  parcelId?: string
  ddsId?: string
}

export async function createAuditLog(params: AuditLogParams): Promise<void> {
  const payload = JSON.stringify({
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    newData: params.newData,
    timestamp: new Date().toISOString(),
    userId: params.userId,
  })

  const dataHash = createHash('sha256').update(payload).digest('hex')

  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      userEmail: params.userEmail,
      userRole: params.userRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      previousData: params.previousData as object | undefined,
      newData: params.newData as object | undefined,
      dataHash,
      ipAddress: params.ipAddress,
      deviceId: params.deviceId,
      userAgent: params.userAgent,
      producerId: params.producerId,
      parcelId: params.parcelId,
      ddsId: params.ddsId,
    },
  })
}
