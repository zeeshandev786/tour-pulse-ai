import type { PropertyCreateInput, PropertyUpdateInput } from '@tourpulse/shared';
import { api } from './client.js';
import type { Paginated, PropertyDTO, PropertySummaryDTO } from './types.js';

export type PropertyListParams = {
  q?: string;
  includeArchived?: boolean;
  city?: string;
  hasLockbox?: boolean;
  hasGate?: boolean;
  sort?: 'updated' | 'address' | 'city';
  groupBy?: 'city';
  page?: number;
  limit?: number;
};

export function listProperties(params: PropertyListParams = {}) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.includeArchived) qs.set('includeArchived', 'true');
  if (params.city) qs.set('city', params.city);
  if (params.hasLockbox) qs.set('hasLockbox', 'true');
  if (params.hasGate) qs.set('hasGate', 'true');
  if (params.sort) qs.set('sort', params.sort);
  if (params.groupBy) qs.set('groupBy', params.groupBy);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs}` : '';
  return api.get<Paginated<PropertySummaryDTO>>(`/properties${suffix}`);
}

export const listPropertyCities = (): Promise<string[]> => api.get('/properties/cities');

export const getProperty = (id: string): Promise<PropertyDTO> => api.get(`/properties/${id}`);
export const createProperty = (input: PropertyCreateInput): Promise<PropertyDTO> =>
  api.post('/properties', input);
export const updateProperty = (id: string, input: PropertyUpdateInput): Promise<PropertyDTO> =>
  api.patch(`/properties/${id}`, input);
export const archiveProperty = (id: string): Promise<void> => api.delete(`/properties/${id}`);
export const restoreProperty = (id: string): Promise<PropertyDTO> =>
  api.post(`/properties/${id}/restore`);
