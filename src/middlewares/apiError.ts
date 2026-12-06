import type { ApiError as ApiErrorBody } from '@/types/apiContract.js'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorBody['code'],
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}
