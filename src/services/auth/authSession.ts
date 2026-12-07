import type { IncomingHttpHeaders } from 'node:http'

import type { Session } from '@/types/apiContract.js'

export type ReadSession = (headers: IncomingHttpHeaders) => Promise<Session>
