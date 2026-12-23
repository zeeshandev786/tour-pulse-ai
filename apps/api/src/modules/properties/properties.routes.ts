import { Router } from 'express';
import {
  propertyCreateSchema,
  propertyListQuerySchema,
  propertyUpdateSchema,
} from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as propertiesController from './properties.controller.js';

export const propertiesRouter = Router();

propertiesRouter.get('/', validate({ query: propertyListQuerySchema }), propertiesController.list);
propertiesRouter.get('/cities', propertiesController.cities);
propertiesRouter.post('/', validate({ body: propertyCreateSchema }), propertiesController.create);
propertiesRouter.get('/:id', propertiesController.get);
propertiesRouter.patch(
  '/:id',
  validate({ body: propertyUpdateSchema }),
  propertiesController.update,
);
propertiesRouter.delete('/:id', propertiesController.archive);
propertiesRouter.post('/:id/restore', propertiesController.restore);
