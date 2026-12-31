import { z } from 'zod';
import { NAV_APPS } from '../enums.js';
import { e164PhoneSchema, hhmmSchema, locationInputSchema, timezoneSchema } from './common.js';
import { fullNameSchema } from './auth.js';

// HTML inputs always submit empty string when blank, but Zod .optional() only
// bypasses undefined — not "". Pre-process empty/null to undefined so the phone
// field can be safely left blank in forms.
const optionalPhoneSchema = z.preprocess(
  (val) => (val === '' || val == null ? undefined : val),
  e164PhoneSchema.optional(),
);

export const brokerageNameSchema = z.string().trim().max(120);

export const workingHoursSchema = z
  .object({
    days: z.array(z.number().int().min(1).max(7)).min(1),
    start: hhmmSchema,
    end: hhmmSchema,
  })
  .strict();

export const preferencesInputSchema = z
  .object({
    workingHours: workingHoursSchema,
    bufferMinutes: z.number().int().min(0).max(60),
    defaultShowingMinutes: z.number().int().min(10).max(120),
    startLocation: locationInputSchema.nullable(),
    returnToStartDefault: z.boolean(),
    navApp: z.enum(NAV_APPS),
    mileageRateCents: z.number().int().min(0).max(1000).nullable(),
  })
  .strict();
export type PreferencesInput = z.infer<typeof preferencesInputSchema>;

export const mePatchSchema = z
  .object({
    fullName: fullNameSchema.optional(),
    phone: optionalPhoneSchema,
    brokerageName: brokerageNameSchema.optional(),
    timezone: timezoneSchema.optional(),
    preferences: preferencesInputSchema.partial().optional(),
  })
  .strict();
export type MePatchInput = z.infer<typeof mePatchSchema>;

export const onboardingInputSchema = z
  .object({
    fullName: fullNameSchema,
    phone: optionalPhoneSchema,
    brokerageName: brokerageNameSchema.optional(),
    timezone: timezoneSchema,
    preferences: preferencesInputSchema,
  })
  .strict();
export type OnboardingInput = z.infer<typeof onboardingInputSchema>;
