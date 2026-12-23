import { Router } from 'express';
import { agendaQuerySchema } from '@tourpulse/shared';
import { validate } from '../../lib/validate.js';
import * as agendaController from './agenda.controller.js';

export const agendaRouter = Router();

agendaRouter.get('/', validate({ query: agendaQuerySchema }), agendaController.get);
