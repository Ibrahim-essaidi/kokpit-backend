import type { ApiError } from '@/types/apiContract.js'

// Stub posé par unit-test-writer (KOM-06) : aucune logique, à implémenter.

export function toAuthApiError(_error: unknown): ApiError {
  return { message: '' } as ApiError
}
