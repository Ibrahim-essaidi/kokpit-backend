import type { IncomingHttpHeaders, Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import express from 'express'
import { afterEach, describe, expect, it } from 'vitest'

import { errorHandler } from '@/middlewares/errorHandler.js'
import { requireSession } from '@/middlewares/requireSession/requireSession.js'
import type { Session } from '@/types/apiContract.js'

// La lecture réelle de session (Better Auth, cookie) est remplacée par un faux lecteur
// injecté : il ne reconnaît qu'un cookie précis. La lecture réelle est couverte par les
// smokes RM8 et RM12. On teste ici la décision « pas de session → 401 ».

const VALID_SESSION_COOKIE = 'better-auth.session_token=valid-token'

const connectedSession: Session = {
  user: { id: 'user-1', name: 'Marc', email: 'marc@x.com' },
}

async function readSessionFromCookie(headers: IncomingHttpHeaders): Promise<Session> {
  return headers.cookie === VALID_SESSION_COOKIE ? connectedSession : null
}

let server: Server | undefined

async function startAppWithProtectedRoute() {
  const app = express()
  app.get('/protected', requireSession(readSessionFromCookie), (_req, res) => {
    res.status(200).json({ ok: true })
  })
  app.use(errorHandler)

  server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, () => resolve(listeningServer))
  })
  const { port } = server.address() as AddressInfo

  return `http://127.0.0.1:${port}/protected`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = undefined
})

describe('Paquet 4 : Gestion des erreurs et pannes', () => {
  describe('RM2 : route protégée sans session, 401', () => {
    it('répond 401 à une requête sans cookie de session', async () => {
      const protectedUrl = await startAppWithProtectedRoute()

      const responseWithoutSession = await fetch(protectedUrl)

      expect(responseWithoutSession.status).toBe(401)
    })

    it('répond 401 à une requête dont le cookie ne correspond à aucune session', async () => {
      const protectedUrl = await startAppWithProtectedRoute()

      const responseWithUnknownSession = await fetch(protectedUrl, {
        headers: { cookie: 'better-auth.session_token=expired-token' },
      })

      expect(responseWithUnknownSession.status).toBe(401)
    })

    it('laisse passer jusqu’au handler une requête avec une session', async () => {
      const protectedUrl = await startAppWithProtectedRoute()

      const responseWithSession = await fetch(protectedUrl, { headers: { cookie: VALID_SESSION_COOKIE } })

      expect(responseWithSession.status).toBe(200)
    })
  })
})
