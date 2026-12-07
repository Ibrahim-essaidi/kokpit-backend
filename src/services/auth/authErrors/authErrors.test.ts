import { BASE_ERROR_CODES } from 'better-auth'
import { APIError } from 'better-auth/api'
import { describe, expect, it, test } from 'vitest'

import { Prisma } from '@/generated/prisma/client.js'
import { toAuthApiError } from '@/services/auth/authErrors/authErrors.js'

// Les erreurs Better Auth sont construites avec la vraie classe `APIError` et les vrais
// `BASE_ERROR_CODES`, exactement comme les lèvent les routes de better-auth 1.7.27
// (dist/api/routes/sign-up.mjs et sign-in.mjs). Les erreurs Prisma utilisent les vraies
// classes du client généré. Aucune forme d'erreur n'est inventée.

const PRISMA_CLIENT_VERSION = '7.10.1'

const duplicateEmailOnSignUp = APIError.from(
  'UNPROCESSABLE_ENTITY',
  BASE_ERROR_CODES.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL,
)

const uniqueConstraintViolation = new Prisma.PrismaClientKnownRequestError(
  'Unique constraint failed on the fields: (`email`)',
  { code: 'P2002', clientVersion: PRISMA_CLIENT_VERSION, meta: { modelName: 'User' } },
)

const invalidCredentialsOnSignIn = APIError.from('UNAUTHORIZED', BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD)

describe("Paquet 3 : Unicité de l'email", () => {
  describe('RM9 : email déjà utilisé, EMAIL_ALREADY_EXISTS', () => {
    it("convertit l'erreur « user already exists » de Better Auth en EMAIL_ALREADY_EXISTS", () => {
      const expectedEmailAlreadyExists = {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Un compte avec cet email existe déjà',
      }

      expect(toAuthApiError(duplicateEmailOnSignUp)).toEqual(expectedEmailAlreadyExists)
    })

    it('convertit une violation UNIQUE de Prisma (P2002) en EMAIL_ALREADY_EXISTS, jamais en INTERNAL_ERROR', () => {
      const expectedEmailAlreadyExists = {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Un compte avec cet email existe déjà',
      }

      expect(toAuthApiError(uniqueConstraintViolation)).toEqual(expectedEmailAlreadyExists)
    })
  })
})

describe('Paquet 4 : Gestion des erreurs et pannes', () => {
  describe('RM13 : identifiants incorrects, INVALID_CREDENTIALS', () => {
    it("convertit l'erreur de signin de Better Auth en INVALID_CREDENTIALS", () => {
      const invalidCredentialsError = toAuthApiError(invalidCredentialsOnSignIn)

      expect(invalidCredentialsError.code).toBe('INVALID_CREDENTIALS')
    })

    it('rend un message en français, pas le message anglais de Better Auth', () => {
      const betterAuthMessage = BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD.message

      const invalidCredentialsError = toAuthApiError(invalidCredentialsOnSignIn)

      expect(invalidCredentialsError.message).toMatch(/\S/)
      expect(invalidCredentialsError.message).not.toBe(betterAuthMessage)
    })

    it('rend le même code et le même message pour un email inconnu et un mot de passe faux', () => {
      const unknownEmailOnSignIn = APIError.from('UNAUTHORIZED', BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD)
      const wrongPasswordOnSignIn = APIError.from('UNAUTHORIZED', BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD)
      const unknownEmailError = toAuthApiError(unknownEmailOnSignIn)

      const wrongPasswordError = toAuthApiError(wrongPasswordOnSignIn)

      expect(wrongPasswordError).toMatchObject({ code: 'INVALID_CREDENTIALS' })
      expect(wrongPasswordError).toEqual(unknownEmailError)
    })
  })

  describe('RM18, RM19 : panne, INTERNAL_ERROR distinct du métier', () => {
    const unrecognizedErrors: [string, unknown][] = [
      ['une Error quelconque', new Error('connect ECONNREFUSED 127.0.0.1:5432')],
      ['un timeout', new DOMException('The operation was aborted due to timeout', 'TimeoutError')],
      [
        "une erreur d'initialisation Prisma (base injoignable)",
        new Prisma.PrismaClientInitializationError("Can't reach database server", PRISMA_CLIENT_VERSION),
      ],
      [
        'une erreur Prisma connue autre que P2002',
        new Prisma.PrismaClientKnownRequestError('Timed out fetching a new connection', {
          code: 'P2024',
          clientVersion: PRISMA_CLIENT_VERSION,
        }),
      ],
      ['une erreur 500 de Better Auth', new APIError('INTERNAL_SERVER_ERROR', { message: 'Internal Server Error' })],
      ['une chaîne levée telle quelle', 'boom'],
      ['undefined', undefined],
      ['null', null],
    ]

    test.each(unrecognizedErrors)('convertit %s en INTERNAL_ERROR', (_label, unrecognizedError) => {
      const internalError = toAuthApiError(unrecognizedError)

      expect(internalError.code).toBe('INTERNAL_ERROR')
    })

    test.each(unrecognizedErrors)("ne laisse pas passer le message brut pour %s", (_label, unrecognizedError) => {
      const rawMessage = unrecognizedError instanceof Error ? unrecognizedError.message : String(unrecognizedError)

      const internalError = toAuthApiError(unrecognizedError)

      expect(internalError.message).toMatch(/\S/)
      expect(internalError.message).not.toContain(rawMessage)
    })

    it('rend la forme ApiError { code, message } et rien de plus', () => {
      const databaseDown = new Error('connect ECONNREFUSED 127.0.0.1:5432')

      const internalError = toAuthApiError(databaseDown)

      expect(Object.keys(internalError).sort()).toEqual(['code', 'message'])
    })

    it('rend le même message pour toutes les pannes, indépendamment de la cause', () => {
      const databaseDownError = toAuthApiError(new Error('connect ECONNREFUSED 127.0.0.1:5432'))

      const timeoutError = toAuthApiError(new DOMException('The operation was aborted due to timeout', 'TimeoutError'))

      expect(timeoutError).toMatchObject({ code: 'INTERNAL_ERROR' })
      expect(timeoutError).toEqual(databaseDownError)
    })

    test.each([
      ['un 403 (origine refusée)', APIError.from('FORBIDDEN', BASE_ERROR_CODES.INVALID_ORIGIN)],
      ['un 400 (email invalide)', APIError.from('BAD_REQUEST', BASE_ERROR_CODES.INVALID_EMAIL)],
    ])('convertit %s de Better Auth en VALIDATION_ERROR, pas en INTERNAL_ERROR', (_label, refusedRequest) => {
      const expectedRequestRefused = { code: 'VALIDATION_ERROR', message: 'La requête a été refusée' }

      expect(toAuthApiError(refusedRequest)).toEqual(expectedRequestRefused)
    })

    it("rend un message de panne distinct de celui d'une erreur métier", () => {
      const invalidCredentialsError = toAuthApiError(invalidCredentialsOnSignIn)

      const internalError = toAuthApiError(new Error('connect ECONNREFUSED 127.0.0.1:5432'))

      expect(internalError.code).toBe('INTERNAL_ERROR')
      expect(internalError.message).not.toBe(invalidCredentialsError.message)
    })
  })
})
