import { FastifyInstance } from 'fastify'
import bcryptjs from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { createAuditLog } from '../middleware/auditLog'
import { logger } from '../lib/logger'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

const refreshSchema = z.object({
  refreshToken: z.string(),
})

export async function authRoutes(fastify: FastifyInstance) {
  // POST /auth/login
  fastify.post('/auth/login', async (request, reply) => {
    const result = loginSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ success: false, error: result.error.flatten() })
    }

    const { email, password } = result.data

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.active) {
      return reply.code(401).send({ success: false, error: 'Invalid credentials' })
    }

    const passwordValid = await bcryptjs.compare(password, user.passwordHash)
    if (!passwordValid) {
      return reply.code(401).send({ success: false, error: 'Invalid credentials' })
    }

    const accessToken = fastify.jwt.sign(
      { sub: user.id, email: user.email, role: user.role, type: 'access' },
      { expiresIn: process.env.JWT_EXPIRES_IN ?? '8h' }
    )

    const refreshToken = fastify.jwt.sign(
      { sub: user.id, email: user.email, role: user.role, type: 'refresh' },
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d' }
    )

    await createAuditLog({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      newData: { email: user.email },
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    })

    logger.info(`User logged in: ${email}`)

    return reply.send({
      success: true,
      data: {
        token: accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          active: user.active,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        },
      },
    })
  })

  // POST /auth/refresh
  fastify.post('/auth/refresh', async (request, reply) => {
    const result = refreshSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ success: false, error: result.error.flatten() })
    }

    try {
      const decoded = fastify.jwt.verify<{
        sub: string
        email: string
        role: string
        type: string
      }>(result.data.refreshToken)

      if (decoded.type !== 'refresh') {
        return reply.code(401).send({ success: false, error: 'Invalid token type' })
      }

      const user = await prisma.user.findUnique({ where: { id: decoded.sub } })
      if (!user || !user.active) {
        return reply.code(401).send({ success: false, error: 'User not found or inactive' })
      }

      const newAccessToken = fastify.jwt.sign(
        { sub: user.id, email: user.email, role: user.role, type: 'access' },
        { expiresIn: process.env.JWT_EXPIRES_IN ?? '8h' }
      )

      return reply.send({
        success: true,
        data: { token: newAccessToken },
      })
    } catch {
      return reply.code(401).send({ success: false, error: 'Invalid or expired refresh token' })
    }
  })
}
