import type { ApiError } from '@/types/apiContract.js'

// Stub posé par unit-test-writer (KOM-06) : aucune logique, à implémenter.

export const PASSWORD_MIN_LENGTH = 0
export const PASSWORD_MAX_LENGTH = 0

export type SignUpBody = { name: string; email: string; password: string }

export type SignUpValidation =
  | { success: true; data: SignUpBody }
  | { success: false; error: ApiError }

export function validateSignUpBody(_body: unknown): SignUpValidation {
  return { success: true, data: { name: '', email: '', password: '' } }
}
