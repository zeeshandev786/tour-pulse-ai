import { Router } from 'express';
import { requireAuth } from '../../lib/auth-middleware.js';
import * as aiController from './ai.controller.js';

export const aiRouter = Router();

// GET /api/ai/validate — owner/admin connectivity test (auth required)
aiRouter.get('/validate', requireAuth, aiController.validate);

// GET /api/ai/usage — per-agent usage summary (auth required)
aiRouter.get('/usage', requireAuth, aiController.usageSummary);
