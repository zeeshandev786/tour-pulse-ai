import { parsePhoneNumberWithError } from 'libphonenumber-js';

/** E.164 "+15125550100" -> "(512) 555-0100" for display; falls back to the raw value if unparseable. */
export function formatPhoneDisplay(e164: string | null | undefined): string {
  if (!e164) return '';
  try {
    return parsePhoneNumberWithError(e164).formatNational();
  } catch {
    return e164;
  }
}
