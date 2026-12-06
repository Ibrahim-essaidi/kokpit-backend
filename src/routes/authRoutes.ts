import { Router } from 'express'

import { authHandler } from '@/controllers/authController.js'
import { validateBody } from '@/middlewares/validateBody.js'
import { validateSignUpBody } from '@/services/auth/authValidation/authValidation.js'

export const authRoutes = Router()

authRoutes.post('/sign-up/email', validateBody(validateSignUpBody), authHandler)
authRoutes.all('/*splat', authHandler)
