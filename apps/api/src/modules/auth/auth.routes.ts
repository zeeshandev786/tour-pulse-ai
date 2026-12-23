import { Router } from 'express';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import { requireAuth } from '../../lib/auth-middleware.js';
import { createAuthLimiter, refreshLimiter } from '../../lib/rate-limit.js';
import * as authController from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', createAuthLimiter(), validate({ body: registerSchema }), authController.register);
authRouter.post('/login', createAuthLimiter(), validate({ body: loginSchema }), authController.login);
authRouter.post('/refresh', refreshLimiter, authController.refresh);
authRouter.post('/logout', authController.logout);
authRouter.post(
  '/forgot-password',
  createAuthLimiter(),
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);
authRouter.post('/reset-password', validate({ body: resetPasswordSchema }), authController.resetPassword);
authRouter.post('/change-password', requireAuth, validate({ body: changePasswordSchema }), authController.changePassword);
