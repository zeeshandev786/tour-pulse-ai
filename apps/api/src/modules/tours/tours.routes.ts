import { Router } from 'express';
import {
  replaceStopsSchema,
  scheduleTourSchema,
  setMileageOverrideSchema,
  setOrderSchema,
  tourCreateSchema,
  tourGetQuerySchema,
  tourListQuerySchema,
  tourUpdateSchema,
  updateStopSchema,
} from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as toursController from './tours.controller.js';

export const toursRouter = Router();

toursRouter.get('/', validate({ query: tourListQuerySchema }), toursController.list);
toursRouter.post('/', validate({ body: tourCreateSchema }), toursController.create);
toursRouter.get('/:id', validate({ query: tourGetQuerySchema }), toursController.get);
toursRouter.patch('/:id', validate({ body: tourUpdateSchema }), toursController.update);
toursRouter.put('/:id/stops', validate({ body: replaceStopsSchema }), toursController.replaceStops);
toursRouter.post('/:id/optimize', toursController.optimize);
toursRouter.put('/:id/order', validate({ body: setOrderSchema }), toursController.setOrder);
toursRouter.post('/:id/schedule', validate({ body: scheduleTourSchema }), toursController.schedule);
toursRouter.post('/:id/start', toursController.start);
toursRouter.post('/:id/complete', toursController.complete);
toursRouter.post('/:id/cancel', toursController.cancel);
toursRouter.delete('/:id', toursController.remove);
toursRouter.patch('/:id/stops/:stopId', validate({ body: updateStopSchema }), toursController.updateStop);
toursRouter.patch('/:id/mileage', validate({ body: setMileageOverrideSchema }), toursController.setMileage);
