import type { Request, Response } from 'express';
import type { AgendaQuery } from '@tourpulse/shared';
import * as agendaService from './agenda.service.js';
import { toTourDTO } from '../tours/tours.mapper.js';

export async function get(req: Request, res: Response) {
  const query = req.validatedQuery as AgendaQuery;
  const { date, timezone, tours } = await agendaService.getAgenda(req.user!.id, query.date);
  res.json({
    date,
    timezone,
    tours: await Promise.all(tours.map((tour) => toTourDTO(req.user!.id, tour, { includeCodes: true, includeMatrix: false }))),
  });
}
