import type { PropertyListParams } from './properties.js';

export const queryKeys = {
  me: ['me'] as const,
  config: ['config'] as const,
  agenda: (date?: string) => ['agenda', date] as const,
  tours: (params: { from?: string; to?: string; status?: string[] }) => ['tours', params] as const,
  tour: (id: string) => ['tour', id] as const,
  properties: (params: PropertyListParams) => ['properties', params] as const,
  propertyCities: ['properties', 'cities'] as const,
  property: (id: string) => ['property', id] as const,
  clients: (q?: string) => ['clients', q] as const,
  stats: (period: string) => ['stats', period] as const,
  statsMonthly: (months: number) => ['stats-monthly', months] as const,
  mileage: (from: string, to: string) => ['mileage', from, to] as const,
};
