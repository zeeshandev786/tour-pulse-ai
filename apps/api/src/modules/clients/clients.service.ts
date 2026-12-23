import type { Types } from 'mongoose';
import type { ClientCreateInput, ClientUpdateInput } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import { isValidObjectId } from '../../lib/object-id.js';
import { paginate, type Paginated } from '../../lib/pagination.js';
import { Client, type ClientDoc } from './client.model.js';

export type ListClientsQuery = { q?: string; page: number; limit: number };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listClients(agentId: Types.ObjectId | string, q: ListClientsQuery): Promise<Paginated<ClientDoc>> {
  const filter: Record<string, unknown> = { agentId, archivedAt: null };
  if (q.q && q.q.trim().length >= 2) {
    filter.fullName = new RegExp(`^${escapeRegExp(q.q.trim())}`, 'i');
  }
  return paginate(Client, filter, q, { fullName: 1 });
}

export async function createClient(agentId: Types.ObjectId | string, input: ClientCreateInput): Promise<ClientDoc> {
  return Client.create({
    agentId,
    fullName: input.fullName,
    phone: input.phone ?? null,
    email: input.email ?? null,
    notes: input.notes ?? null,
  });
}

export async function getOwnedClient(agentId: Types.ObjectId | string, id: string): Promise<ClientDoc> {
  if (!isValidObjectId(id)) throw new AppError('NOT_FOUND', 'Not found');
  const client = await Client.findOne({ _id: id, agentId });
  if (!client) throw new AppError('NOT_FOUND', 'Not found');
  return client;
}

export async function updateClient(
  agentId: Types.ObjectId | string,
  id: string,
  input: ClientUpdateInput,
): Promise<ClientDoc> {
  const client = await getOwnedClient(agentId, id);
  if (input.fullName !== undefined) client.fullName = input.fullName;
  if (input.phone !== undefined) client.phone = input.phone;
  if (input.email !== undefined) client.email = input.email;
  if (input.notes !== undefined) client.notes = input.notes;
  await client.save();
  return client;
}

export async function archiveClient(agentId: Types.ObjectId | string, id: string): Promise<void> {
  const client = await getOwnedClient(agentId, id);
  client.archivedAt = new Date();
  await client.save();
}
