import { FastifyRequest, FastifyReply } from 'fastify'

type AllowedRole = 'FIELD_AGENT' | 'REVIEWER' | 'ADMIN' | 'BANK_VIEWER' | 'IMPORTER_VIEWER'

export function requireRole(...roles: AllowedRole[]) {
  return async function (request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const user = request.user
    if (!user) {
      reply.code(401).send({ success: false, error: 'Unauthorized' })
      return
    }
    if (!roles.includes(user.role as AllowedRole)) {
      reply.code(403).send({
        success: false,
        error: `Forbidden: requires one of [${roles.join(', ')}]`,
      })
      return
    }
  }
}
