import { DateTime } from 'luxon';

/** Calendar math on "YYYY-MM-DD" strings — no instants, so no UTC shift and no DST drift. */
export function addDays(localDate: string, days: number): string {
  return DateTime.fromISO(localDate).plus({ days }).toISODate()!;
}

/** Monday (ISO week start) of the week containing `localDate`. */
export function startOfWeek(localDate: string): string {
  return DateTime.fromISO(localDate).startOf('week').toISODate()!;
}

/** Device-local today. Today page prefers the server's agent-timezone date instead. */
export function todayLocal(): string {
  return DateTime.local().toISODate()!;
}

/** "Today" on the agent's calendar (their timezone), not the device's. */
export function todayIn(tz: string): string {
  return DateTime.now().setZone(tz).toISODate()!;
}

export function startOfMonth(localDate: string): string {
  return DateTime.fromISO(localDate).startOf('month').toISODate()!;
}

export function addMonths(localDate: string, months: number): string {
  return DateTime.fromISO(localDate).plus({ months }).toISODate()!;
}

/** Weeks (Mon-first, 7 dates each) that cover the month containing `localDate`. */
export function monthGrid(localDate: string): string[][] {
  const first = startOfMonth(localDate);
  const last = DateTime.fromISO(first).endOf('month').toISODate()!;
  const weeks: string[][] = [];
  for (let w = startOfWeek(first); w <= last; w = addDays(w, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)));
  }
  return weeks;
}
