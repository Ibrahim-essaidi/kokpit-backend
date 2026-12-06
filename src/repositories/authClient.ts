import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { fromNodeHeaders } from 'better-auth/node'

import { env } from '@/config/env.js'
import type { ReadSession } from '@/middlewares/requireSession/requireSession.js'
import { allowedOrigins } from '@/middlewares/cors.js'
import { prisma } from '@/repositories/prismaClient.js'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/services/auth/authValidation/authValidation.js'

export const auth = betterAuth({
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  trustedOrigins: allowedOrigins,
  // Ne vaut que pour les erreurs non-API (Prisma, réseau) : elles remontent brutes jusqu'au
  // controller au lieu d'un 500 sans corps. Les APIError des routes, elles, sortent en réponse.
  onAPIError: { throw: true },
})

export const readSession: ReadSession = async (headers) => {
  const betterAuthSession = await auth.api.getSession({ headers: fromNodeHeaders(headers) })

  if (betterAuthSession === null) return null

  const { id, name, email } = betterAuthSession.user
  return { user: { id, name, email } }
}
