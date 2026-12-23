import { DateTime } from 'luxon';
import type { StatsPeriod } from '@tourpulse/shared';

export function localDateTimeToUtc(localDate: string, hhmm: string, tz: string): Date {
  const dt = DateTime.fromISO(`${localDate}T${hhmm}`, { zone: tz });
  return dt.toUTC().toJSDate();
}

export function utcToLocalHHmm(d: Date, tz: string): string {
  return DateTime.fromJSDate(d, { zone: 'utc' }).setZone(tz).toFormat('HH:mm');
}

export function todayLocal(tz: string): string {
  return DateTime.now().setZone(tz).toISODate() as string;
}

/** e.g. "Oct 3", for the default tour title. */
export function formatMonthDay(d: Date, tz: string): string {
  return DateTime.fromJSDate(d, { zone: 'utc' }).setZone(tz).toFormat('LLL d');
}

export function endOfLocalDayUtc(localDate: string, tz: string): Date {
  return DateTime.fromISO(localDate, { zone: tz }).endOf('day').toUTC().toJSDate();
}

export function periodRange(
  period: StatsPeriod,
  tz: string,
  now: Date = new Date(),
): { from: string | null; to: string | null } {
  if (period === 'all') return { from: null, to: null };
  const dt = DateTime.fromJSDate(now, { zone: 'utc' }).setZone(tz);
  const unit = period === 'week' ? 'week' : period === 'month' ? 'month' : 'year';
  return { from: dt.startOf(unit).toISODate(), to: dt.endOf(unit).toISODate() };
}

/** The period right before the current one (same length), for comparisons. null for 'all'. */
export function previousPeriodRange(
  period: StatsPeriod,
  tz: string,
  now: Date = new Date(),
): { from: string; to: string } | null {
  if (period === 'all') return null;
  const unit = period === 'week' ? 'week' : period === 'month' ? 'month' : 'year';
  const dt = DateTime.fromJSDate(now, { zone: 'utc' }).setZone(tz).minus({ [`${unit}s`]: 1 });
  return { from: dt.startOf(unit).toISODate()!, to: dt.endOf(unit).toISODate()! };
}
