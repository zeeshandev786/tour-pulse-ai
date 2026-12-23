import { Router } from 'express';
import { createAuthLimiter } from '../../lib/rate-limit.js';
import { register } from './beta.controller.js';

export const betaRouter = Router();

const betaLimiter = createAuthLimiter(); // 10 requests per 15 min per IP

betaRouter.post('/register', betaLimiter, register);
