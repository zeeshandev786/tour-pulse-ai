import { z } from 'zod';
import { e164PhoneSchema } from './common.js';
import { fullNameSchema } from './auth.js';

export const clientCreateSchema = z
  .object({
    fullName: fullNameSchema,
    phone: e164PhoneSchema.optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    notes: z.string().max(1000).optional(),
  })
  .strict();
export type ClientCreateInput = z.infer<typeof clientCreateSchema>;

export const clientUpdateSchema = clientCreateSchema.partial();
export type ClientUpdateInput = z.infer<typeof clientUpdateSchema>;

export const clientListQuerySchema = z
  .object({
    q: z.string().max(200).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
export type ClientListQuery = z.infer<typeof clientListQuerySchema>;
