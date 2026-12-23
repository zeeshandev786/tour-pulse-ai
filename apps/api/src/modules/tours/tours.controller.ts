import type { Request, Response } from 'express';
import type {
  ReplaceStopsInput,
  ScheduleTourInput,
  SetMileageOverrideInput,
  SetOrderInput,
  TourCreateInput,
  TourGetQuery,
  TourListQuery,
  TourUpdateInput,
  UpdateStopInput,
} from '@tourpulse/shared';
import { param, type TypedRequest } from '../../lib/http.js';
import * as toursService from './tours.service.js';
import { toTourDTO, toTourSummaryDTO } from './tours.mapper.js';

export async function list(req: Request, res: Response) {
  const query = req.validatedQuery as TourListQuery;
  const { items, page, limit, total } = await toursService.listTours(req.user!.id, query);
  res.json({ items: await Promise.all(items.map((t) => toTourSummaryDTO(req.user!.id, t))), page, limit, total });
}

export async function create(req: TypedRequest<TourCreateInput>, res: Response) {
  const tour = await toursService.createTour(req.user!.id, req.body);
  res.status(201).json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function get(req: Request, res: Response) {
  const query = req.validatedQuery as TourGetQuery;
  const tour = await toursService.getTour(req.user!.id, param(req, 'id'));
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: query.include === 'codes', includeMatrix: true }));
}

export async function update(req: TypedRequest<TourUpdateInput>, res: Response) {
  const tour = await toursService.updateTour(req.user!.id, param(req, 'id'), req.body);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function replaceStops(req: TypedRequest<ReplaceStopsInput>, res: Response) {
  const tour = await toursService.replaceStops(req.user!.id, param(req, 'id'), req.body.stops);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function optimize(req: Request, res: Response) {
  const { tour, summary } = await toursService.optimizeTour(req.user!.id, param(req, 'id'));
  res.json({ tour: await toTourDTO(req.user!.id, tour, { includeCodes: false }), result: summary });
}

export async function setOrder(req: TypedRequest<SetOrderInput>, res: Response) {
  const tour = await toursService.setManualOrder(req.user!.id, param(req, 'id'), req.body.stopIds);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function schedule(req: TypedRequest<ScheduleTourInput>, res: Response) {
  const tour = await toursService.scheduleTour(req.user!.id, param(req, 'id'), req.body.acknowledgeViolations ?? false);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function start(req: Request, res: Response) {
  const tour = await toursService.startTour(req.user!.id, param(req, 'id'));
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function complete(req: Request, res: Response) {
  const tour = await toursService.completeTour(req.user!.id, param(req, 'id'));
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function cancel(req: Request, res: Response) {
  const tour = await toursService.cancelTour(req.user!.id, param(req, 'id'));
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function remove(req: Request, res: Response) {
  await toursService.deleteTour(req.user!.id, param(req, 'id'));
  res.status(204).end();
}

export async function updateStop(req: TypedRequest<UpdateStopInput>, res: Response) {
  const tour = await toursService.updateStop(req.user!.id, param(req, 'id'), param(req, 'stopId'), req.body);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}

export async function setMileage(req: TypedRequest<SetMileageOverrideInput>, res: Response) {
  const tour = await toursService.setMileageOverride(req.user!.id, param(req, 'id'), req.body.overrideMiles);
  res.json(await toTourDTO(req.user!.id, tour, { includeCodes: false }));
}
