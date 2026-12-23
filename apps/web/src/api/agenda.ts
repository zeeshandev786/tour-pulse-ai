import { api } from './client.js';
import type { TourDTO } from './types.js';

export const getAgenda = (
  date?: string,
): Promise<{ date: string; timezone: string; tours: TourDTO[] }> =>
  api.get(`/agenda${date ? `?date=${date}` : ''}`);
