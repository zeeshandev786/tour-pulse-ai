import { z } from 'zod';
import { localDateSchema } from './common.js';

export const agendaQuerySchema = z.object({ date: localDateSchema.optional() }).strict();
export type AgendaQuery = z.infer<typeof agendaQuerySchema>;
