import { Router } from 'express'

import { authHandler, getSession } from '@/controllers/authController.js'
import { validateBody } from '@/middlewares/validateBody.js'
import {
  validateSignInBody,
  validateSignUpBody,
  validateUpdateUserBody,
} from '@/services/auth/authValidation/authValidation.js'

export const authRoutes = Router()

authRoutes.post('/sign-up/email', validateBody(validateSignUpBody), authHandler)
authRoutes.post('/sign-in/email', validateBody(validateSignInBody), authHandler)
authRoutes.post('/update-user', validateBody(validateUpdateUserBody), authHandler)
authRoutes.get('/get-session', getSession)
authRoutes.all('/*splat', authHandler)
