import { Router } from 'express';
import { autocompleteInputSchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import { autocompleteLimiter } from '../../lib/rate-limit.js';
import * as geoController from './geo.controller.js';

export const geoRouter = Router();

geoRouter.post('/autocomplete', autocompleteLimiter, validate({ body: autocompleteInputSchema }), geoController.autocomplete);
