import '@fastify/jwt'

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      sub: string
      email: string
      role: string
      type: 'access' | 'refresh'
    }
    user: {
      id: string
      email: string
      role: string
    }
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    user: {
      id: string
      email: string
      role: string
    }
  }
}
