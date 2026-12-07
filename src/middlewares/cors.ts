import corsMiddleware from 'cors'

import { allowedOrigins } from '@/config/allowedOrigins.js'

export const cors = corsMiddleware({ origin: allowedOrigins, credentials: true })
