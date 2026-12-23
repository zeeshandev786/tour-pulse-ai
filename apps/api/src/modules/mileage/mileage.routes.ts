import { Router } from 'express';
import { mileageExportSchema, mileageQuerySchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as mileageController from './mileage.controller.js';

export const mileageRouter = Router();

mileageRouter.get('/', validate({ query: mileageQuerySchema }), mileageController.get);
mileageRouter.get('/export.csv', validate({ query: mileageQuerySchema }), mileageController.exportCsv);
mileageRouter.post('/export.csv', validate({ body: mileageExportSchema }), mileageController.exportCsv);
