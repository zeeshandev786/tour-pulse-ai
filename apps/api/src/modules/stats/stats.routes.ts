import { Router } from 'express';
import { statsMonthlyQuerySchema, statsSummaryQuerySchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as statsController from './stats.controller.js';

export const statsRouter = Router();

statsRouter.get('/summary', validate({ query: statsSummaryQuerySchema }), statsController.summary);
statsRouter.get('/monthly', validate({ query: statsMonthlyQuerySchema }), statsController.monthly);
statsRouter.get('/insights', validate({ query: statsSummaryQuerySchema }), statsController.insights);
