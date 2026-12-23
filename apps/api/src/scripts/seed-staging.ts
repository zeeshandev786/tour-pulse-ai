/**
 * Creates (or resets) a demo account for showing Order 1 to the customer — see
 * 09_testing_and_acceptance.md §4. Bypasses the service layer and Google APIs entirely: properties
 * use hardcoded real Austin, TX landmarks, and tour schedules are computed locally with a
 * haversine-based matrix (the same technique demo-tour.ts uses), so this never needs live credentials.
 *
 * Usage: npm run seed:staging -w apps/api
 */
import argon2 from 'argon2';
import { DateTime } from 'luxon';
import {
  buildSchedule,
  computeMetrics,
  optimize,
  orderByEntry,
  type RoutingInput,
  type StopInput,
} from '@tourpulse/shared';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../db/mongoose.js';
import { encryptSecret } from '../lib/crypto.js';
import { createLogger } from '../lib/logger.js';
import { User } from '../modules/users/user.model.js';
import { Client, type ClientDoc } from '../modules/clients/client.model.js';
import { Property, type PropertyDoc } from '../modules/properties/property.model.js';
import { Tour } from '../modules/tours/tour.model.js';

if (env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data in production.');
  process.exit(1);
}

const logger = createLogger('Seed');

const DEMO_EMAIL = 'demo@tourpulse.test';
const DEMO_PASSWORD = 'TourPulseDemo123!';
const TZ = 'America/Chicago';

const OFFICE = {
  formattedAddress: '206 E 9th St, Austin, TX 78701, USA',
  lat: 30.2696,
  lng: -97.7405,
};

const LANDMARKS = [
  {
    label: 'State Capitol showing',
    formattedAddress: '1100 Congress Ave, Austin, TX 78701, USA',
    lat: 30.2747,
    lng: -97.7404,
  },
  {
    label: 'City Hall listing',
    formattedAddress: '301 W 2nd St, Austin, TX 78701, USA',
    lat: 30.2656,
    lng: -97.7472,
  },
  {
    label: 'Bowie St condo',
    formattedAddress: '550 Bowie St, Austin, TX 78703, USA',
    lat: 30.2666,
    lng: -97.7521,
  },
  {
    label: 'Zilker area home',
    formattedAddress: '2100 Barton Springs Rd, Austin, TX 78746, USA',
    lat: 30.2669,
    lng: -97.7728,
  },
  {
    label: 'The Domain unit',
    formattedAddress: '3400 Domain Blvd, Austin, TX 78758, USA',
    lat: 30.402,
    lng: -97.7245,
  },
  {
    label: 'Barton Creek property',
    formattedAddress: '2901 S Capital of Texas Hwy, Austin, TX 78746, USA',
    lat: 30.2564,
    lng: -97.8114,
  },
  {
    label: 'West Campus unit',
    formattedAddress: '110 Inner Campus Dr, Austin, TX 78705, USA',
    lat: 30.2861,
    lng: -97.7394,
  },
  {
    label: 'Airport-area home',
    formattedAddress: '3600 Presidential Blvd, Austin, TX 78719, USA',
    lat: 30.1975,
    lng: -97.6664,
  },
] as const;

// Extra demo properties (fictional addresses near each city centre) so Properties has several pages and city groups.
const CITY_CENTRES = [
  { city: 'Austin', zip: '78704', lat: 30.2449, lng: -97.7695 },
  { city: 'Round Rock', zip: '78664', lat: 30.5083, lng: -97.6789 },
  { city: 'Cedar Park', zip: '78613', lat: 30.5052, lng: -97.8203 },
  { city: 'Pflugerville', zip: '78660', lat: 30.4394, lng: -97.62 },
  { city: 'Georgetown', zip: '78626', lat: 30.6333, lng: -97.678 },
  { city: 'Lakeway', zip: '78734', lat: 30.363, lng: -97.9795 },
  { city: 'Kyle', zip: '78640', lat: 29.9891, lng: -97.8772 },
] as const;
const STREETS = ['Oak', 'Maple', 'Cedar', 'Willow', 'Pecan', 'Live Oak'];
const EXTRA_PROPERTIES = CITY_CENTRES.flatMap((c, ci) =>
  Array.from({ length: ci === 0 ? 6 : 4 }, (_, k) => {
    const street = STREETS[(ci + k) % STREETS.length]!;
    return {
      label: k % 2 === 0 ? `${street} St ${c.city} home` : null,
      formattedAddress: `${100 + ci * 40 + k * 17} ${street} St, ${c.city}, TX ${c.zip}, USA`,
      city: c.city,
      lat: c.lat + ((k % 3) - 1) * 0.006 + k * 0.0013,
      lng: c.lng + ((k % 2) - 0.5) * 0.008 - k * 0.0011,
    };
  }),
);

const CLIENT_NAMES = [
  'Morgan Lee',
  'Priya Shah',
  'Jordan Alvarez',
  'Sam Okafor',
  'Taylor Brooks',
  'Avery Kim',
  'Riley Nguyen',
  'Casey Foster',
  'Dana Whitfield',
  'Elliot Park',
  'Harper Diaz',
  'Noah Bennett',
];

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toLocation(place: { formattedAddress: string; lat: number; lng: number; city?: string }) {
  return {
    placeId: null,
    formattedAddress: place.formattedAddress,
    street: place.formattedAddress.split(',')[0]!,
    city: place.city ?? 'Austin',
    state: 'TX',
    zip: place.formattedAddress.match(/\b(\d{5})\b/)?.[1] ?? null,
    point: { type: 'Point' as const, coordinates: [place.lng, place.lat] as [number, number] },
  };
}

/** Builds a real computed schedule (planned times, drive legs, metrics) for a set of properties. */
function scheduleFor(properties: PropertyDoc[], startAtMs: number) {
  const points = [
    OFFICE,
    ...properties.map((p) => ({
      lat: p.location.point.coordinates[1]!,
      lng: p.location.point.coordinates[0]!,
    })),
  ];
  const durationsSec = points.map((a) =>
    points.map((b) => Math.round((haversineMeters(a, b) * 1.3) / 11.2)),
  );
  const distancesM = points.map((a) => points.map((b) => haversineMeters(a, b) * 1.3));

  const stops: StopInput[] = properties.map((p, i) => ({
    id: p._id.toString(),
    nodeIndex: i + 1,
    entryIndex: i,
    durationSec: 30 * 60,
    window: null,
  }));

  const input: RoutingInput = {
    startAtMs,
    bufferSec: 15 * 60,
    returnToStart: true,
    durationsSec,
    distancesM,
    stops,
    latestEndMs: null,
  };
  const result = optimize(input);
  const baseline = buildSchedule(input, orderByEntry(stops));
  const metrics = computeMetrics(input, result);
  return { input, result, baselineDriveSec: baseline.driveSec, metrics };
}

function buildTourStops(properties: PropertyDoc[], schedule: ReturnType<typeof scheduleFor>) {
  const byId = new Map(properties.map((p) => [p._id.toString(), p]));
  const scheduledById = new Map(schedule.result.stops.map((s) => [s.id, s]));
  return schedule.result.order.map((id, entryIndex) => {
    const property = byId.get(id)!;
    const sched = scheduledById.get(id)!;
    return {
      propertyId: property._id,
      entryIndex,
      propertySnapshot: {
        formattedAddress: property.location.formattedAddress,
        label: property.label,
        point: property.location.point,
      },
      durationMinutes: 30,
      window: null,
      plannedArrivalAt: new Date(sched.arrivalMs),
      plannedStartAt: new Date(sched.startMs),
      plannedEndAt: new Date(sched.endMs),
      waitMinutes: Math.round(sched.waitSec / 60),
      driveSecondsFromPrev: sched.driveSecFromPrev,
      distanceMetersFromPrev: sched.distanceMFromPrev,
      status: 'pending' as const,
      statusChangedAt: null,
      showingRequest: { status: 'not_requested' as const, channel: null, updatedAt: null },
      agentNotes: null,
    };
  });
}

async function main() {
  await connectDB();
  logger.info('Seeding demo account...');

  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    await Promise.all([
      Property.deleteMany({ agentId: existing._id }),
      Client.deleteMany({ agentId: existing._id }),
      Tour.deleteMany({ agentId: existing._id }),
      User.deleteOne({ _id: existing._id }),
    ]);
  }

  const user = await User.create({
    email: DEMO_EMAIL,
    passwordHash: await argon2.hash(DEMO_PASSWORD),
    fullName: 'Demo Agent',
    brokerageName: 'TourPulse Realty',
    subscriptionTier: 'top_producer',
    timezone: TZ,
    preferences: {
      workingHours: { days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' },
      bufferMinutes: 15,
      defaultShowingMinutes: 30,
      startLocation: toLocation(OFFICE),
      returnToStartDefault: true,
      navApp: 'google',
      mileageRateCents: 67,
    },
    onboarding: { completedAt: new Date(), demoViewedAt: new Date() },
  });

  const properties = await Property.insertMany(
    [...LANDMARKS, ...EXTRA_PROPERTIES].map((landmark, i) => ({
      agentId: user._id,
      location: toLocation(landmark),
      label: landmark.label,
      mlsNumber: i % 3 === 0 ? `MLS${700000 + i * 37}` : null,
      lockboxCode: i % 4 === 3 ? null : encryptSecret(String(1000 + i * 111)),
      archivedAt: i === 12 || i === 25 ? new Date() : null,
      gateCode: i % 2 === 0 ? encryptSecret(String(2000 + i)) : null,
      showingInstructions: 'Please remove shoes. Turn off lights when leaving.',
      listingAgent: {
        name: 'Alex Rivera',
        phone: '+15125550100',
        email: 'alex@examplerealty.test',
        brokerage: 'Example Realty',
      },
    })),
  );

  const clients = await Client.insertMany(
    CLIENT_NAMES.map((fullName, i) => ({
      agentId: user._id,
      fullName,
      phone: `+1512555${String(200 + i).padStart(4, '0')}`,
      email: `${fullName.toLowerCase().replace(' ', '.')}@example.test`,
      notes:
        i < 3 || i % 3 === 0
          ? 'Pre-approved, wants 3 bed / 2 bath near downtown. Prefers afternoons.'
          : null,
      archivedAt: i === 3 || i === 11 ? new Date() : null,
    })),
  );

  const now = DateTime.now().setZone(TZ);

  async function createTour(opts: {
    localDate: DateTime;
    startHour: number;
    status: 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
    client: ClientDoc;
    propertyIdx: number[];
    overrideMiles?: number;
  }) {
    const props = opts.propertyIdx.map((i) => properties[i]!);
    const startAt = opts.localDate
      .set({ hour: opts.startHour, minute: 0, second: 0, millisecond: 0 })
      .toUTC();
    const schedule = scheduleFor(props, startAt.toMillis());
    const stops = buildTourStops(props, schedule);
    const endMs = schedule.result.endMs;

    await Tour.create({
      agentId: user._id,
      clientId: opts.client._id,
      title: `Tour with ${opts.client.fullName}`,
      localDate: opts.localDate.toISODate(),
      timezone: TZ,
      startAt: startAt.toJSDate(),
      endAt: new Date(endMs),
      startLocation: toLocation(OFFICE),
      returnToStart: true,
      bufferMinutes: 15,
      status: opts.status,
      orderMode: 'optimized',
      stops: stops.map((s, i) => {
        const at = new Date(s.plannedEndAt);
        if (opts.status === 'completed')
          return i === 1 && stops.length > 2 && opts.localDate.day % 4 === 0
            ? {
                ...s,
                status: 'skipped',
                statusChangedAt: at,
                agentNotes: 'Seller cancelled last minute.',
              }
            : {
                ...s,
                status: 'done',
                statusChangedAt: at,
                agentNotes: 'Client liked the kitchen.',
              };
        if (opts.status === 'in_progress')
          return i === 0 ? { ...s, status: 'done', statusChangedAt: at } : s;
        if (opts.status === 'scheduled')
          return {
            ...s,
            showingRequest: [
              { status: 'approved', channel: 'sms', updatedAt: new Date() },
              { status: 'requested', channel: 'email', updatedAt: new Date() },
              { status: 'declined', channel: 'sms', updatedAt: new Date() },
            ][i % 3]!,
          };
        return s;
      }),
      needsRecompute: false,
      feasible: schedule.result.feasible,
      violations: [],
      metrics: {
        driveSeconds: schedule.result.driveSec,
        distanceMeters: schedule.result.distanceM,
        baselineDriveSeconds: schedule.baselineDriveSec,
        baselineDistanceMeters: schedule.metrics.baselineDistanceMeters,
        savedDriveSeconds: schedule.metrics.savedDriveSeconds,
        savedDistanceMeters: schedule.metrics.savedDistanceMeters,
        showingsCount: stops.length,
        computedAt: new Date(),
        trafficAware: false,
      },
      mileage: { overrideMiles: opts.overrideMiles ?? null },
      completedAt: opts.status === 'completed' ? new Date(endMs) : null,
      cancelledAt: opts.status === 'cancelled' ? new Date() : null,
    });
  }

  await createTour({
    localDate: now,
    startHour: 13,
    status: 'scheduled',
    client: clients[0]!,
    propertyIdx: [0, 1, 2],
  });
  await createTour({
    localDate: now.plus({ days: 1 }),
    startHour: 10,
    status: 'scheduled',
    client: clients[1]!,
    propertyIdx: [3, 4],
  });

  // More activity: today (morning in progress + afternoon/evening), then two weeks of upcoming tours.
  await createTour({
    localDate: now,
    startHour: 9,
    status: 'in_progress',
    client: clients[4]!,
    propertyIdx: [8, 9, 10],
  });
  await createTour({
    localDate: now,
    startHour: 16,
    status: 'scheduled',
    client: clients[5]!,
    propertyIdx: [11, 13, 14, 15],
  });
  const upcoming: [number, number, 'scheduled' | 'draft', number, number[]][] = [
    // [days ahead, start hour, status, client, property indexes (non-archived)]
    [1, 14, 'scheduled', 6, [16, 17, 18]],
    [2, 9, 'scheduled', 7, [19, 20, 21, 22]],
    [2, 15, 'scheduled', 0, [4, 6]],
    [4, 10, 'scheduled', 8, [23, 24, 26]],
    [4, 14, 'draft', 9, [27, 28]],
    [5, 11, 'scheduled', 1, [29, 30, 31]],
    [6, 9, 'scheduled', 2, [32, 33, 34]],
    [7, 13, 'scheduled', 10, [35, 36, 37]],
    [8, 10, 'draft', 4, [1, 2, 3]],
    [9, 15, 'scheduled', 5, [8, 15, 20]],
    [10, 11, 'scheduled', 6, [5, 7, 36]],
    [12, 14, 'draft', 7, [17, 22, 30]],
  ];
  for (const [ahead, startHour, status, c, propertyIdx] of upcoming) {
    await createTour({
      localDate: now.plus({ days: ahead }),
      startHour,
      status,
      client: clients[c]!,
      propertyIdx,
    });
  }

  await createTour({
    localDate: now.plus({ days: 3 }),
    startHour: 14,
    status: 'draft',
    client: clients[2]!,
    propertyIdx: [5, 6],
  });
  await createTour({
    localDate: now.minus({ days: 1 }),
    startHour: 15,
    status: 'cancelled',
    client: clients[1]!,
    propertyIdx: [7, 0],
  });
  await createTour({
    localDate: now.minus({ days: 2 }),
    startHour: 10,
    status: 'completed',
    client: clients[0]!,
    propertyIdx: [1, 2],
    overrideMiles: 18.5,
  });

  // ~13 months of completed tours with a growing workload, so every stats period and its comparison has data.
  // Deterministic LCG: re-seeding gives the same picture.
  let seed = 42;
  const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const DAYS_BACK = 400;
  for (let back = 3; back <= DAYS_BACK; back++) {
    const localDate = now.minus({ days: back });
    if (localDate.weekday === 7) continue;
    const busyness = 0.3 + 0.35 * (1 - back / DAYS_BACK); // 30% of days a year ago -> 65% recently
    const weekendBoost = localDate.weekday === 6 ? 0.15 : 0;
    if (rand() > busyness + weekendBoost) continue;
    const stopsCount = 2 + Math.floor(rand() * 4); // 2..5
    const first = Math.floor(rand() * LANDMARKS.length);
    await createTour({
      localDate,
      startHour: 9 + Math.floor(rand() * 7),
      status: 'completed',
      client: clients[Math.floor(rand() * 3)]!,
      propertyIdx: Array.from(
        { length: stopsCount },
        (_, k) => (first + k * 3) % LANDMARKS.length,
      ).filter((v, i, arr) => arr.indexOf(v) === i),
      overrideMiles: localDate.day % 11 === 0 ? 20 + Math.round(rand() * 120) / 10 : undefined,
    });
  }

  logger.info(`Demo account ready: ${DEMO_EMAIL}`);
  await disconnectDB();
}

main().catch((err) => {
  logger.error('Seed failed', err);
  process.exit(1);
});
