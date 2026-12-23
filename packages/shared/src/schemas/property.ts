import { z } from 'zod';
import { e164PhoneSchema, locationInputSchema } from './common.js';

const codeSchema = z.string().min(1).max(40);

const listingAgentSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    phone: e164PhoneSchema.optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    brokerage: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export const propertyCreateSchema = z
  .object({
    location: locationInputSchema,
    label: z.string().trim().min(1).max(60).optional(),
    mlsNumber: z.string().trim().min(1).max(30).optional(),
    lockboxCode: codeSchema.optional(),
    gateCode: codeSchema.optional(),
    showingInstructions: z.string().max(2000).optional(),
    listingAgent: listingAgentSchema.optional(),
  })
  .strict();
export type PropertyCreateInput = z.infer<typeof propertyCreateSchema>;

export const propertyUpdateSchema = z
  .object({
    location: locationInputSchema.optional(),
    label: z.string().trim().min(1).max(60).optional(),
    mlsNumber: z.string().trim().min(1).max(30).optional(),
    lockboxCode: codeSchema.nullable().optional(),
    gateCode: codeSchema.nullable().optional(),
    showingInstructions: z.string().max(2000).optional(),
    listingAgent: listingAgentSchema.optional(),
  })
  .strict();
export type PropertyUpdateInput = z.infer<typeof propertyUpdateSchema>;

export const propertyListQuerySchema = z
  .object({
    q: z.string().max(200).optional(),
    includeArchived: z.coerce.boolean().default(false),
    city: z.string().max(100).optional(),
    // 'true' only: z.coerce.boolean() would turn "false" into true
    hasLockbox: z.literal('true').optional(),
    hasGate: z.literal('true').optional(),
    sort: z.enum(['updated', 'address', 'city']).default('updated'),
    order: z.enum(['asc', 'desc']).optional(),
    groupBy: z.literal('city').optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
export type PropertyListQuery = z.infer<typeof propertyListQuerySchema>;
