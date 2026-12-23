import type {
  ReplaceStopsInput,
  ScheduleTourInput,
  SetMileageOverrideInput,
  SetOrderInput,
  TourCreateInput,
  TourUpdateInput,
  UpdateStopInput,
} from '@tourpulse/shared';
import { api } from './client.js';
import type { OptimizationSummary, Paginated, TourDTO, TourSummaryDTO } from './types.js';

export function listTours(
  params: { from?: string; to?: string; status?: string[]; limit?: number } = {},
) {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.status?.length) qs.set('status', params.status.join(','));
  const suffix = qs.toString() ? `?${qs}` : '';
  return api.get<Paginated<TourSummaryDTO>>(`/tours${suffix}`);
}

export const createTour = (input: TourCreateInput): Promise<TourDTO> => api.post('/tours', input);
export const getTour = (id: string, includeCodes = false): Promise<TourDTO> =>
  api.get(`/tours/${id}${includeCodes ? '?include=codes' : ''}`);
export const updateTour = (id: string, input: TourUpdateInput): Promise<TourDTO> =>
  api.patch(`/tours/${id}`, input);
export const replaceStops = (id: string, input: ReplaceStopsInput): Promise<TourDTO> =>
  api.put(`/tours/${id}/stops`, input);
export const optimizeTour = (id: string): Promise<{ tour: TourDTO; result: OptimizationSummary }> =>
  api.post(`/tours/${id}/optimize`);
export const setOrder = (id: string, input: SetOrderInput): Promise<TourDTO> =>
  api.put(`/tours/${id}/order`, input);
export const scheduleTour = (id: string, input: ScheduleTourInput = {}): Promise<TourDTO> =>
  api.post(`/tours/${id}/schedule`, input);
export const startTour = (id: string): Promise<TourDTO> => api.post(`/tours/${id}/start`);
export const completeTour = (id: string): Promise<TourDTO> => api.post(`/tours/${id}/complete`);
export const cancelTour = (id: string): Promise<TourDTO> => api.post(`/tours/${id}/cancel`);
export const deleteTour = (id: string): Promise<void> => api.delete(`/tours/${id}`);
export const updateStop = (
  tourId: string,
  stopId: string,
  input: UpdateStopInput,
): Promise<TourDTO> => api.patch(`/tours/${tourId}/stops/${stopId}`, input);
export const setMileageOverride = (id: string, input: SetMileageOverrideInput): Promise<TourDTO> =>
  api.patch(`/tours/${id}/mileage`, input);
