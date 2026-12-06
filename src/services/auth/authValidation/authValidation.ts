import { z } from 'zod'

import type { ApiError } from '@/types/apiContract.js'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

// Même message pour un prénom absent, vide ou blanc : les 3 cas doivent être indiscernables (RM20).
const NAME_REQUIRED_MESSAGE = 'Le prénom est obligatoire'
const EMAIL_INVALID_MESSAGE = "L'email n'est pas valide"

const signUpBodySchema = z.object(
  {
    name: z.string({ error: NAME_REQUIRED_MESSAGE }).trim().min(1, { error: NAME_REQUIRED_MESSAGE }),
    email: z
      .string({ error: EMAIL_INVALID_MESSAGE })
      .trim()
      .toLowerCase()
      .pipe(z.email({ error: EMAIL_INVALID_MESSAGE })),
    password: z
      .string({ error: 'Le mot de passe est obligatoire' })
      .min(PASSWORD_MIN_LENGTH, {
        error: `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères`,
      })
      .max(PASSWORD_MAX_LENGTH, {
        error: `Le mot de passe doit contenir au plus ${PASSWORD_MAX_LENGTH} caractères`,
      }),
  },
  { error: 'Le formulaire est invalide' },
)

export type SignUpBody = z.infer<typeof signUpBodySchema>

export type SignUpValidation =
  | { success: true; data: SignUpBody }
  | { success: false; error: ApiError }

export function validateSignUpBody(body: unknown): SignUpValidation {
  const parsed = signUpBodySchema.safeParse(body)

  if (parsed.success) return { success: true, data: parsed.data }

  return {
    success: false,
    error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Le formulaire est invalide' },
  }
}
