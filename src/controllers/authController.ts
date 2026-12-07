import type { NextFunction, Request, Response } from 'express'
import { APIError } from 'better-auth/api'
import { fromNodeHeaders } from 'better-auth/node'

import { ApiError } from '@/middlewares/apiError.js'
import { auth, readSessionWithCookies } from '@/repositories/authClient.js'
import { toAuthApiError } from '@/services/auth/authErrors/authErrors.js'
import type { ApiError as ApiErrorBody } from '@/types/apiContract.js'

const STATUS_BY_CODE: Partial<Record<ApiErrorBody['code'], number>> = {
  VALIDATION_ERROR: 400,
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_CREDENTIALS: 401,
}

function toHttpError(error: unknown): ApiError {
  const { code, message } = toAuthApiError(error)
  // La panne arrive à errorHandler déjà emballée en ApiError, qui ne la logge donc pas : on le fait ici.
  if (code === 'INTERNAL_ERROR') console.error(error)
  return new ApiError(STATUS_BY_CODE[code] ?? 500, code, message)
}

// On ne passe pas par toNodeHandler : il relit le flux brut de la requête, déjà consommé
// par express.json(), et ignorerait le body normalisé par validateBody (vérifié dans better-call 1.4.6).
function toFetchRequest(req: Request, body: unknown): globalThis.Request {
  const headers = fromNodeHeaders(req.headers)
  headers.delete('content-length')
  const hasBody = body !== undefined && req.method !== 'GET' && req.method !== 'HEAD'

  return new globalThis.Request(`${req.protocol}://${req.get('host')}${req.originalUrl}`, {
    method: req.method,
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
  })
}

export async function authHandler(req: Request, res: Response, next: NextFunction) {
  let response: globalThis.Response
  try {
    response = await auth.handler(toFetchRequest(req, res.locals.body ?? req.body))
  } catch (error) {
    next(toHttpError(error))
    return
  }

  // On intercepte la RÉPONSE, pas une exception : une APIError levée par une route Better Auth
  // (doublon, identifiants faux) est convertie en réponse dès la route, avant onAPIError.throw
  // (vérifié dans better-call 1.4.6, endpoint.mjs). On reconstruit l'APIError depuis le corps.
  if (!response.ok) {
    const errorBody = await response.json().catch(() => undefined)
    next(toHttpError(APIError.fromStatus(response.status as ConstructorParameters<typeof APIError>[0], errorBody)))
    return
  }

  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') res.setHeader(name, value)
  })
  const cookies = response.headers.getSetCookie()
  if (cookies.length > 0) res.setHeader('set-cookie', cookies)
  res.status(response.status).send(Buffer.from(await response.arrayBuffer()))
}

export async function getSession(req: Request, res: Response, next: NextFunction) {
  let sessionWithCookies: Awaited<ReturnType<typeof readSessionWithCookies>>
  try {
    sessionWithCookies = await readSessionWithCookies(req.headers)
  } catch (error) {
    next(toHttpError(error))
    return
  }

  if (sessionWithCookies.setCookies.length > 0) res.setHeader('set-cookie', sessionWithCookies.setCookies)
  res.status(200).json(sessionWithCookies.session)
}
