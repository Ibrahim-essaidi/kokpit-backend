import type { IncomingHttpHeaders } from 'node:http'

import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { fromNodeHeaders } from 'better-auth/node'

import { allowedOrigins } from '@/config/allowedOrigins.js'
import { env } from '@/config/env.js'
import { prisma } from '@/repositories/prismaClient.js'
import type { ReadSession } from '@/services/auth/authSession.js'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/services/auth/authValidation/authValidation.js'
import type { Session } from '@/types/apiContract.js'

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

// Le token et les champs internes de Better Auth ne sortent pas : seul SessionUser est exposé.
export async function readSessionWithCookies(
  headers: IncomingHttpHeaders,
): Promise<{ session: Session; setCookies: string[] }> {
  const { headers: responseHeaders, response } = await auth.api.getSession({
    headers: fromNodeHeaders(headers),
    returnHeaders: true,
  })
  const setCookies = responseHeaders.getSetCookie()

  if (response === null) return { session: null, setCookies }

  const { id, name, email } = response.user
  return { session: { user: { id, name, email } }, setCookies }
}

export const readSession: ReadSession = async (headers) => (await readSessionWithCookies(headers)).session
