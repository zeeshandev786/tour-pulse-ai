import { Router } from 'express';
import { clientCreateSchema, clientListQuerySchema, clientUpdateSchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as clientsController from './clients.controller.js';

export const clientsRouter = Router();

clientsRouter.get('/', validate({ query: clientListQuerySchema }), clientsController.list);
clientsRouter.post('/', validate({ body: clientCreateSchema }), clientsController.create);
clientsRouter.patch('/:id', validate({ body: clientUpdateSchema }), clientsController.update);
clientsRouter.delete('/:id', clientsController.archive);
