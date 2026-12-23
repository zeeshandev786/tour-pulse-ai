import { Types } from 'mongoose';
import { DateTime } from 'luxon';
import { metersToMiles, secondsToMinutes, type StatsPeriod } from '@tourpulse/shared';
import { periodRange, previousPeriodRange } from '../../lib/time.js';
import { Tour } from '../tours/tour.model.js';

const METERS_PER_MILE = 1609.344;

type StatsAgg = {
  toursCount: number;
  showingsCount?: number;
  driveSeconds?: number;
  savedDriveSeconds: number;
  distanceMeters: number;
  savedDistanceMeters: number;
};

// Uses overrideMiles (converted to meters) in place of the planned distance whenever an agent
// manually adjusted mileage, so stats match the mileage log — see 05_backend_modules.md §8.
const distanceExpr = {
  $cond: [{ $ne: ['$mileage.overrideMiles', null] }, { $multiply: ['$mileage.overrideMiles', METERS_PER_MILE] }, '$metrics.distanceMeters'],
};

async function aggregateRange(agentId: Types.ObjectId | string, from: string | null, to: string | null) {
  const match: Record<string, unknown> = { agentId: new Types.ObjectId(agentId), status: 'completed', metrics: { $ne: null } };
  if (from || to) {
    match.localDate = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  }

  const [agg] = await Tour.aggregate<StatsAgg>([
    { $match: match },
    {
      $group: {
        _id: null,
        toursCount: { $sum: 1 },
        showingsCount: { $sum: '$metrics.showingsCount' },
        driveSeconds: { $sum: '$metrics.driveSeconds' },
        savedDriveSeconds: { $sum: '$metrics.savedDriveSeconds' },
        distanceMeters: { $sum: distanceExpr },
        savedDistanceMeters: { $sum: '$metrics.savedDistanceMeters' },
      },
    },
  ]);

  return {
    toursCount: agg?.toursCount ?? 0,
    showingsCount: agg?.showingsCount ?? 0,
    driveMinutes: secondsToMinutes(agg?.driveSeconds ?? 0),
    savedDriveMinutes: secondsToMinutes(agg?.savedDriveSeconds ?? 0),
    milesDriven: metersToMiles(agg?.distanceMeters ?? 0),
    milesSaved: metersToMiles(agg?.savedDistanceMeters ?? 0),
  };
}

export async function getSummary(agentId: Types.ObjectId | string, period: StatsPeriod, tz: string) {
  const { from, to } = periodRange(period, tz);
  const prev = previousPeriodRange(period, tz);
  const [current, previous] = await Promise.all([
    aggregateRange(agentId, from, to),
    prev ? aggregateRange(agentId, prev.from, prev.to) : null,
  ]);
  return { period, from, to, ...current, previous };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

type Bucket = { key: string; tours: number; miles: number; driveMinutes: number; savedMinutes: number };

/** Travel breakdown for completed tours: time series, weekday load, most-visited properties. */
export async function getInsights(agentId: Types.ObjectId | string, period: StatsPeriod, tz: string) {
  const { from, to } = periodRange(period, tz);
  const match: Record<string, unknown> = { agentId: new Types.ObjectId(agentId), status: 'completed', metrics: { $ne: null } };
  if (from && to) match.localDate = { $gte: from, $lte: to };
  const tours = await Tour.find(match).select('title localDate metrics mileage stops.status stops.propertySnapshot').lean();

  const byDay = period === 'week' || period === 'month';
  const bucketKey = (localDate: string) => (byDay ? localDate : localDate.slice(0, 7));

  // Zero-filled buckets so quiet days/months show up as gaps instead of disappearing.
  const buckets = new Map<string, Bucket>();
  const first = from ?? tours.map((t) => t.localDate).sort()[0];
  if (first) {
    const end = DateTime.fromISO(to ?? DateTime.now().setZone(tz).toISODate()!);
    for (let d = DateTime.fromISO(first); d <= end; d = d.plus(byDay ? { days: 1 } : { months: 1 })) {
      const key = bucketKey(d.toISODate()!);
      buckets.set(key, { key, tours: 0, miles: 0, driveMinutes: 0, savedMinutes: 0 });
    }
  }

  const weekdays = Array.from({ length: 7 }, (_, i) => ({ weekday: i + 1, tours: 0, miles: 0 }));
  const visits = new Map<string, { address: string; label: string | null; visits: number }>();
  const showings = { done: 0, skipped: 0 };
  let longest: { title: string; localDate: string; miles: number } | null = null;

  for (const t of tours) {
    const miles = t.mileage?.overrideMiles ?? metersToMiles(t.metrics!.distanceMeters);
    const bucket = buckets.get(bucketKey(t.localDate)) ?? { key: bucketKey(t.localDate), tours: 0, miles: 0, driveMinutes: 0, savedMinutes: 0 };
    buckets.set(bucket.key, bucket);
    bucket.tours += 1;
    bucket.miles += miles;
    bucket.driveMinutes += secondsToMinutes(t.metrics!.driveSeconds);
    bucket.savedMinutes += secondsToMinutes(t.metrics!.savedDriveSeconds);

    const wd = weekdays[DateTime.fromISO(t.localDate).weekday - 1]!;
    wd.tours += 1;
    wd.miles += miles;

    if (!longest || miles > longest.miles) longest = { title: t.title, localDate: t.localDate, miles };

    for (const stop of t.stops) {
      if (stop.status === 'done') showings.done += 1;
      else if (stop.status === 'skipped') showings.skipped += 1;
      else continue;
      const address = stop.propertySnapshot.formattedAddress;
      const entry = visits.get(address) ?? { address, label: stop.propertySnapshot.label ?? null, visits: 0 };
      entry.visits += 1;
      visits.set(address, entry);
    }
  }

  return {
    period,
    granularity: byDay ? ('day' as const) : ('month' as const),
    series: [...buckets.values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((b) => ({ ...b, miles: round1(b.miles), driveMinutes: Math.round(b.driveMinutes), savedMinutes: Math.round(b.savedMinutes) })),
    byWeekday: weekdays.map((w) => ({ ...w, miles: round1(w.miles) })),
    topProperties: [...visits.values()].sort((a, b) => b.visits - a.visits).slice(0, 5),
    showings,
    longestTour: longest ? { ...longest, miles: round1(longest.miles) } : null,
  };
}

export async function getMonthly(agentId: Types.ObjectId | string, months: number, tz: string) {
  const now = DateTime.now().setZone(tz);
  const labels = Array.from({ length: months }, (_, i) => now.minus({ months: months - 1 - i }).toFormat('yyyy-MM'));
  const from = `${labels[0]}-01`;
  const to = now.endOf('month').toISODate() as string;

  const rows = await Tour.aggregate<StatsAgg & { _id: string }>([
    {
      $match: {
        agentId: new Types.ObjectId(agentId),
        status: 'completed',
        metrics: { $ne: null },
        localDate: { $gte: from, $lte: to },
      },
    },
    {
      $group: {
        _id: { $substrBytes: ['$localDate', 0, 7] },
        toursCount: { $sum: 1 },
        savedDriveSeconds: { $sum: '$metrics.savedDriveSeconds' },
        distanceMeters: { $sum: distanceExpr },
        savedDistanceMeters: { $sum: '$metrics.savedDistanceMeters' },
      },
    },
  ]);
  const byMonth = new Map(rows.map((r) => [r._id, r]));

  return labels.map((month) => {
    const row = byMonth.get(month);
    return {
      month,
      toursCount: row?.toursCount ?? 0,
      savedDriveMinutes: secondsToMinutes(row?.savedDriveSeconds ?? 0),
      milesDriven: metersToMiles(row?.distanceMeters ?? 0),
      milesSaved: metersToMiles(row?.savedDistanceMeters ?? 0),
    };
  });
}
