import { z } from 'zod';
import { STATS_PERIODS } from '../enums.js';

export const statsSummaryQuerySchema = z.object({ period: z.enum(STATS_PERIODS).default('month') }).strict();
export type StatsSummaryQuery = z.infer<typeof statsSummaryQuerySchema>;

export const statsMonthlyQuerySchema = z.object({ months: z.coerce.number().int().min(1).max(12).default(6) }).strict();
export type StatsMonthlyQuery = z.infer<typeof statsMonthlyQuerySchema>;
