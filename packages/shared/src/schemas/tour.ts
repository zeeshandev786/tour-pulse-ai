import { z } from 'zod';
import { hhmmSchema, localDateSchema, locationInputSchema, objectIdSchema } from './common.js';
import { TOUR_STATUSES } from '../enums.js';

const windowInputSchema = z
  .object({ from: hhmmSchema, to: hhmmSchema })
  .strict()
  .nullable();

export const stopInputSchema = z
  .object({
    stopId: objectIdSchema.optional(),
    propertyId: objectIdSchema,
    durationMinutes: z.number().int().min(5).max(180).optional(),
    window: windowInputSchema.optional(),
  })
  .strict();
export type TourStopInput = z.infer<typeof stopInputSchema>;

export const tourCreateSchema = z
  .object({
    localDate: localDateSchema,
    startTime: hhmmSchema,
    startLocation: locationInputSchema.optional(),
    returnToStart: z.boolean().optional(),
    bufferMinutes: z.number().int().min(0).max(60).optional(),
    clientId: objectIdSchema.nullable().optional(),
    title: z.string().trim().min(1).max(120).optional(),
    // Capped at the routing engine's hard ceiling (12), not MAX_STOPS_PER_TOUR (env-configurable,
    // default 10) — the service layer enforces that with a 422 TOO_MANY_STOPS, not a 400 here.
    stops: z.array(stopInputSchema).min(1).max(12),
  })
  .strict();
export type TourCreateInput = z.infer<typeof tourCreateSchema>;

export const tourUpdateSchema = z
  .object({
    localDate: localDateSchema.optional(),
    startTime: hhmmSchema.optional(),
    startLocation: locationInputSchema.optional(),
    returnToStart: z.boolean().optional(),
    bufferMinutes: z.number().int().min(0).max(60).optional(),
    clientId: objectIdSchema.nullable().optional(),
    title: z.string().trim().min(1).max(120).optional(),
  })
  .strict();
export type TourUpdateInput = z.infer<typeof tourUpdateSchema>;

export const replaceStopsSchema = z.object({ stops: z.array(stopInputSchema).min(1).max(12) }).strict();
export type ReplaceStopsInput = z.infer<typeof replaceStopsSchema>;

export const setOrderSchema = z.object({ stopIds: z.array(objectIdSchema).min(1) }).strict();
export type SetOrderInput = z.infer<typeof setOrderSchema>;

export const scheduleTourSchema = z.object({ acknowledgeViolations: z.boolean().optional() }).strict();
export type ScheduleTourInput = z.infer<typeof scheduleTourSchema>;

export const showingRequestUpdateSchema = z
  .object({
    status: z.enum(['not_requested', 'requested', 'approved', 'declined']),
    channel: z.enum(['sms', 'email']).optional(),
  })
  .strict();

export const updateStopSchema = z
  .object({
    status: z.enum(['pending', 'done', 'skipped']).optional(),
    agentNotes: z.string().max(1000).nullable().optional(),
    showingRequest: showingRequestUpdateSchema.optional(),
  })
  .strict();
export type UpdateStopInput = z.infer<typeof updateStopSchema>;

export const setMileageOverrideSchema = z.object({ overrideMiles: z.number().min(0).max(1000).nullable() }).strict();
export type SetMileageOverrideInput = z.infer<typeof setMileageOverrideSchema>;

export const tourListQuerySchema = z
  .object({
    from: localDateSchema.optional(),
    to: localDateSchema.optional(),
    status: z
      .string()
      .transform((s) => s.split(','))
      .pipe(z.array(z.enum(TOUR_STATUSES)))
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
export type TourListQuery = z.infer<typeof tourListQuerySchema>;

export const tourGetQuerySchema = z.object({ include: z.literal('codes').optional() }).strict();
export type TourGetQuery = z.infer<typeof tourGetQuerySchema>;
