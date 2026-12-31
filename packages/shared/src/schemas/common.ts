import { z } from 'zod';
import { parsePhoneNumberWithError } from 'libphonenumber-js';

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const hhmmSchema = z.string().regex(HHMM_RE, 'Expected time in HH:mm format');
export const localDateSchema = z.string().regex(LOCAL_DATE_RE, 'Expected date in YYYY-MM-DD format');

// Intl.supportedValuesOf is not available in all environments (older browsers, some SSR contexts).
// Fall back to accepting any non-empty IANA-looking string; the server validates authoritatively.
let _supportedTimezones: Set<string>;
try {
  _supportedTimezones = new Set(Intl.supportedValuesOf('timeZone'));
} catch {
  _supportedTimezones = new Set();
}
export const timezoneSchema =
  _supportedTimezones.size > 0
    ? z.string().refine((tz) => _supportedTimezones.has(tz), 'Unknown IANA timezone')
    : z.string().min(1, 'Timezone is required');

export const objectIdSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

export const locationInputSchema = z.object({
  placeId: z.string().min(1),
  sessionToken: z.string().uuid().optional(),
});
export type LocationInput = z.infer<typeof locationInputSchema>;

/** Normalizes to E.164, defaulting to US when no country code is given (D11 in 01_scope_and_decisions.md). */
export const e164PhoneSchema = z.string().transform((value, ctx) => {
  try {
    const parsed = parsePhoneNumberWithError(value, 'US');
    if (!parsed.isValid()) throw new Error('invalid');
    return parsed.number;
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Invalid phone number' });
    return z.NEVER;
  }
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
