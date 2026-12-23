import type { Request, Response } from 'express';
import type { StatsMonthlyQuery, StatsSummaryQuery } from '@tourpulse/shared';
import { getAgentTimezone } from '../users/users.service.js';
import * as statsService from './stats.service.js';

export async function summary(req: Request, res: Response) {
  const query = req.validatedQuery as StatsSummaryQuery;
  const tz = await getAgentTimezone(req.user!.id);
  res.json(await statsService.getSummary(req.user!.id, query.period, tz));
}

export async function monthly(req: Request, res: Response) {
  const query = req.validatedQuery as StatsMonthlyQuery;
  const tz = await getAgentTimezone(req.user!.id);
  res.json({ items: await statsService.getMonthly(req.user!.id, query.months, tz) });
}

export async function insights(req: Request, res: Response) {
  const query = req.validatedQuery as StatsSummaryQuery;
  const tz = await getAgentTimezone(req.user!.id);
  res.json(await statsService.getInsights(req.user!.id, query.period, tz));
}
