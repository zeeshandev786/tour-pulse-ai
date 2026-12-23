import { z } from 'zod';
import { localDateSchema } from './common.js';

export const mileageQuerySchema = z.object({ from: localDateSchema.optional(), to: localDateSchema.optional() }).strict();
export const mileageExportSchema = z
  .object({
    from: localDateSchema.optional(),
    to: localDateSchema.optional(),
    tourIds: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(1000).optional(),
  })
  .strict();
export type MileageExport = z.infer<typeof mileageExportSchema>;
export type MileageQuery = z.infer<typeof mileageQuerySchema>;
