import type { Request, Response } from 'express';
import type { MileageExport, MileageQuery } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import { User } from '../users/user.model.js';
import * as mileageService from './mileage.service.js';

export async function get(req: Request, res: Response) {
  const query = req.validatedQuery as MileageQuery;
  res.json(await mileageService.getMileageReport(req.user!.id, query.from, query.to));
}

export async function exportCsv(req: Request, res: Response) {
  const user = await User.findById(req.user!.id).select('subscriptionTier').lean();
  if (user?.subscriptionTier !== 'top_producer' && user?.subscriptionTier !== 'team') {
    throw new AppError('PLAN_REQUIRED', 'CSV export is available on the Top Producer and Team plans.');
  }
  const { from, to, tourIds } = (req.method === 'POST' ? req.body : req.validatedQuery) as MileageExport;
  await mileageService.streamMileageCsv(req.user!.id, from, to, res, tourIds);
}
