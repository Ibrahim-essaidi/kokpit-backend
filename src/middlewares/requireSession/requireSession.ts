import type { NextFunction, Request, Response } from 'express'

import { ApiError } from '@/middlewares/apiError.js'
import type { ReadSession } from '@/services/auth/authSession.js'

export type { ReadSession }

export function requireSession(readSession: ReadSession) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const session = await readSession(req.headers)

    if (session === null) {
      next(new ApiError(401, 'UNAUTHORIZED', 'Tu dois être connecté pour accéder à cette page'))
      return
    }

    next()
  }
}
