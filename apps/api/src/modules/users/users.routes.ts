import { Router } from 'express';
import { mePatchSchema, onboardingInputSchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as usersController from './users.controller.js';

export const usersRouter = Router();

usersRouter.get('/', usersController.getMe);
usersRouter.patch('/', validate({ body: mePatchSchema }), usersController.updateMe);
usersRouter.post('/onboarding', validate({ body: onboardingInputSchema }), usersController.completeOnboarding);
usersRouter.post('/demo-viewed', usersController.markDemoViewed);
