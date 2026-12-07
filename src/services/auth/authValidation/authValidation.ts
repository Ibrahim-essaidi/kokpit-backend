import { z } from 'zod'

import type { ApiError } from '@/types/apiContract.js'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

// Même message pour un prénom absent, vide ou blanc : les 3 cas doivent être indiscernables (RM20).
const NAME_REQUIRED_MESSAGE = 'Le prénom est obligatoire'
const EMAIL_INVALID_MESSAGE = "L'email n'est pas valide"
const PASSWORD_REQUIRED_MESSAGE = 'Le mot de passe est obligatoire'
const INVALID_FORM_MESSAGE = 'Le formulaire est invalide'

const nameSchema = z.string({ error: NAME_REQUIRED_MESSAGE }).trim().min(1, { error: NAME_REQUIRED_MESSAGE })

const emailSchema = z
  .string({ error: EMAIL_INVALID_MESSAGE })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: EMAIL_INVALID_MESSAGE }))

const signUpBodySchema = z.object(
  {
    name: nameSchema,
    email: emailSchema,
    password: z
      .string({ error: PASSWORD_REQUIRED_MESSAGE })
      .min(PASSWORD_MIN_LENGTH, {
        error: `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères`,
      })
      .max(PASSWORD_MAX_LENGTH, {
        error: `Le mot de passe doit contenir au plus ${PASSWORD_MAX_LENGTH} caractères`,
      }),
  },
  { error: INVALID_FORM_MESSAGE },
)

// Pas de minimum de 8 au signin : un mot de passe court est simplement faux et doit ressortir
// en INVALID_CREDENTIALS (RM13). Le maximum reste, Better Auth le refuse avant de chercher le compte.
const signInBodySchema = z.object(
  {
    email: emailSchema,
    password: z
      .string({ error: PASSWORD_REQUIRED_MESSAGE })
      .min(1, { error: PASSWORD_REQUIRED_MESSAGE })
      .max(PASSWORD_MAX_LENGTH, {
        error: `Le mot de passe doit contenir au plus ${PASSWORD_MAX_LENGTH} caractères`,
      }),
  },
  { error: INVALID_FORM_MESSAGE },
)

// Objet ouvert : seul le prénom est à nous, les autres champs restent validés par Better Auth.
const updateUserBodySchema = z.looseObject({ name: nameSchema.optional() }, { error: INVALID_FORM_MESSAGE })

export type SignUpBody = z.infer<typeof signUpBodySchema>
export type SignInBody = z.infer<typeof signInBodySchema>
export type UpdateUserBody = z.infer<typeof updateUserBodySchema>

type Validation<T> = { success: true; data: T } | { success: false; error: ApiError }

export type SignUpValidation = Validation<SignUpBody>

function validateWith<T>(schema: z.ZodType<T>, body: unknown): Validation<T> {
  const parsed = schema.safeParse(body)

  if (parsed.success) return { success: true, data: parsed.data }

  return {
    success: false,
    error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? INVALID_FORM_MESSAGE },
  }
}

export function validateSignUpBody(body: unknown): SignUpValidation {
  return validateWith(signUpBodySchema, body)
}

export function validateSignInBody(body: unknown): Validation<SignInBody> {
  return validateWith(signInBodySchema, body)
}

export function validateUpdateUserBody(body: unknown): Validation<UpdateUserBody> {
  return validateWith(updateUserBodySchema, body)
}
