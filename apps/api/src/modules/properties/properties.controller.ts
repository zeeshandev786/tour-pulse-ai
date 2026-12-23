import type { Request, Response } from 'express';
import type {
  PropertyCreateInput,
  PropertyListQuery,
  PropertyUpdateInput,
} from '@tourpulse/shared';
import { param, type TypedRequest } from '../../lib/http.js';
import * as propertiesService from './properties.service.js';
import { toPropertyDTO, toPropertySummaryDTO } from './properties.mapper.js';

export async function list(req: Request, res: Response) {
  const query = req.validatedQuery as PropertyListQuery;
  const { items, page, limit, total } = await propertiesService.listProperties(req.user!.id, query);
  res.json({ items: items.map(toPropertySummaryDTO), page, limit, total });
}

export async function cities(req: Request, res: Response) {
  res.json(await propertiesService.listCities(req.user!.id));
}

export async function create(req: TypedRequest<PropertyCreateInput>, res: Response) {
  const property = await propertiesService.createProperty(req.user!.id, req.body);
  res.status(201).json(toPropertyDTO(property));
}

export async function get(req: Request, res: Response) {
  const property = await propertiesService.getProperty(req.user!.id, param(req, 'id'));
  res.json(toPropertyDTO(property));
}

export async function update(req: TypedRequest<PropertyUpdateInput>, res: Response) {
  const property = await propertiesService.updateProperty(req.user!.id, param(req, 'id'), req.body);
  res.json(toPropertyDTO(property));
}

export async function archive(req: Request, res: Response) {
  await propertiesService.archiveProperty(req.user!.id, param(req, 'id'));
  res.status(204).end();
}

export async function restore(req: Request, res: Response) {
  const property = await propertiesService.restoreProperty(req.user!.id, param(req, 'id'));
  res.json(toPropertyDTO(property));
}
