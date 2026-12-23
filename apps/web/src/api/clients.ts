import type { ClientCreateInput, ClientUpdateInput } from '@tourpulse/shared';
import { api } from './client.js';
import type { ClientDTO, Paginated } from './types.js';

export function listClients(q?: string) {
  const suffix = q ? `?q=${encodeURIComponent(q)}` : '';
  return api.get<Paginated<ClientDTO>>(`/clients${suffix}`);
}
export const createClient = (input: ClientCreateInput): Promise<ClientDTO> =>
  api.post('/clients', input);
export const updateClient = (id: string, input: ClientUpdateInput): Promise<ClientDTO> =>
  api.patch(`/clients/${id}`, input);
export const archiveClient = (id: string): Promise<void> => api.delete(`/clients/${id}`);
