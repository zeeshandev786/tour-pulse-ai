import type { Request, Response } from 'express';
import type { ClientCreateInput, ClientListQuery, ClientUpdateInput } from '@tourpulse/shared';
import { param, type TypedRequest } from '../../lib/http.js';
import * as clientsService from './clients.service.js';
import { toClientDTO } from './clients.mapper.js';

export async function list(req: Request, res: Response) {
  const query = req.validatedQuery as ClientListQuery;
  const { items, page, limit, total } = await clientsService.listClients(req.user!.id, query);
  res.json({ items: items.map(toClientDTO), page, limit, total });
}

export async function create(req: TypedRequest<ClientCreateInput>, res: Response) {
  const client = await clientsService.createClient(req.user!.id, req.body);
  res.status(201).json(toClientDTO(client));
}

export async function update(req: TypedRequest<ClientUpdateInput>, res: Response) {
  const client = await clientsService.updateClient(req.user!.id, param(req, 'id'), req.body);
  res.json(toClientDTO(client));
}

export async function archive(req: Request, res: Response) {
  await clientsService.archiveClient(req.user!.id, param(req, 'id'));
  res.status(204).end();
}
