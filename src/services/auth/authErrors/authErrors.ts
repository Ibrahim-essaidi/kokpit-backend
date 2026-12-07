import { BASE_ERROR_CODES } from 'better-auth'
import { isAPIError } from 'better-auth/api'

import { Prisma } from '@/generated/prisma/client.js'
import type { ApiError } from '@/types/apiContract.js'

const EMAIL_ALREADY_EXISTS: ApiError = {
  code: 'EMAIL_ALREADY_EXISTS',
  message: 'Un compte avec cet email existe déjà',
}

// Même message pour un email inconnu et un mot de passe faux : la connexion ne révèle rien (RM13).
const INVALID_CREDENTIALS: ApiError = {
  code: 'INVALID_CREDENTIALS',
  message: 'Email ou mot de passe incorrect',
}

const REQUEST_REFUSED: ApiError = {
  code: 'VALIDATION_ERROR',
  message: 'La requête a été refusée',
}

const INTERNAL_ERROR: ApiError = {
  code: 'INTERNAL_ERROR',
  message: 'Une erreur est survenue, réessaie dans un instant',
}

const PRISMA_UNIQUE_CONSTRAINT_VIOLATION = 'P2002'

function betterAuthErrorCode(error: unknown): unknown {
  return isAPIError(error) ? (error.body as { code?: unknown } | undefined)?.code : undefined
}

export function toAuthApiError(error: unknown): ApiError {
  const betterAuthCode = betterAuthErrorCode(error)

  if (betterAuthCode === BASE_ERROR_CODES.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL.code) return { ...EMAIL_ALREADY_EXISTS }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === PRISMA_UNIQUE_CONSTRAINT_VIOLATION
  ) {
    return { ...EMAIL_ALREADY_EXISTS }
  }
  if (betterAuthCode === BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD.code) return { ...INVALID_CREDENTIALS }
  // Un 4xx non reconnu est une requête refusée, pas une panne : il ne doit pas passer pour un 500.
  if (isAPIError(error) && error.statusCode >= 400 && error.statusCode < 500) return { ...REQUEST_REFUSED }

  return { ...INTERNAL_ERROR }
}
