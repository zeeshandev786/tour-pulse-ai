import { api } from './client.js';
import type { StatsInsightsDTO, StatsMonthDTO, StatsSummaryDTO } from './types.js';

export const getStatsSummary = (
  period: 'week' | 'month' | 'year' | 'all',
): Promise<StatsSummaryDTO> => api.get(`/stats/summary?period=${period}`);
export const getStatsMonthly = (months = 6): Promise<{ items: StatsMonthDTO[] }> =>
  api.get(`/stats/monthly?months=${months}`);
export const getStatsInsights = (
  period: 'week' | 'month' | 'year' | 'all',
): Promise<StatsInsightsDTO> => api.get(`/stats/insights?period=${period}`);
