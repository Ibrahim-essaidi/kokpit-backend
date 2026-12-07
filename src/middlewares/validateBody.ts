import type { NextFunction, Request, Response } from 'express'

import { ApiError } from '@/middlewares/apiError.js'
import type { ApiError as ApiErrorBody } from '@/types/apiContract.js'

export type BodyValidator<T> = (body: unknown) => { success: true; data: T } | { success: false; error: ApiErrorBody }

export function validateBody<T>(validate: BodyValidator<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const validation = validate(req.body)

    if (!validation.success) {
      next(new ApiError(400, validation.error.code, validation.error.message))
      return
    }

    res.locals.body = validation.data
    next()
  }
}
