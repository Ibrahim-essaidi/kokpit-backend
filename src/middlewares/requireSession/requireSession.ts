import type { IncomingHttpHeaders } from 'node:http'

import type { NextFunction, Request, Response } from 'express'

import type { Session } from '@/types/apiContract.js'

// Stub posé par unit-test-writer (KOM-06) : aucune logique, à implémenter.

export type ReadSession = (headers: IncomingHttpHeaders) => Promise<Session>

export function requireSession(_readSession: ReadSession) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    next()
  }
}
