import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../lib/prisma'

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    await request.jwtVerify()

    const payload = request.user as { id?: string; sub?: string; email: string; role: string }
    const userId = payload.id ?? payload.sub

    if (!userId) {
      reply.code(401).send({ success: false, error: 'Invalid token payload' })
      return
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, active: true },
    })

    if (!user || !user.active) {
      reply.code(401).send({ success: false, error: 'User not found or inactive' })
      return
    }

    request.user = { id: user.id, email: user.email, role: user.role }
  } catch (err) {
    reply.code(401).send({ success: false, error: 'Unauthorized' })
  }
}
