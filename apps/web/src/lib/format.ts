import { DateTime } from 'luxon';

/** "1:30 PM" in the given (agent) timezone — never the device's. */
export function formatTime(iso: string, tz: string): string {
  return DateTime.fromISO(iso, { zone: 'utc' }).setZone(tz).toFormat('h:mm a');
}

/** "Sat, Oct 3" */
export function formatDateLabel(localDate: string): string {
  return DateTime.fromISO(localDate).toFormat('ccc, LLL d');
}

/** "17:00" -> "5:00 PM" — for already-local wall-clock strings (no timezone conversion needed). */
export function formatHHmm(hhmm: string): string {
  return DateTime.fromFormat(hhmm, 'HH:mm').toFormat('h:mm a');
}

/** A UTC ISO instant -> "HH:mm" in the given (agent) timezone, e.g. for feeding back into a time input. */
export function toLocalHHmm(iso: string, tz: string): string {
  return DateTime.fromISO(iso, { zone: 'utc' }).setZone(tz).toFormat('HH:mm');
}

export function formatMiles(miles: number): string {
  return `${miles.toFixed(1)} mi`;
}

export function formatMinutes(totalMinutes: number): string {
  const minutes = Math.round(totalMinutes);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
