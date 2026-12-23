import type { Types } from 'mongoose';
import {
  buildSchedule,
  computeMetrics,
  optimize,
  type OptimizeResult,
  type RoutingMetrics,
  type TourStopInput as SharedStopInput,
  type TourCreateInput,
  type TourUpdateInput,
  type UpdateStopInput,
} from '@tourpulse/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { isValidObjectId } from '../../lib/object-id.js';
import { paginate, type Paginated } from '../../lib/pagination.js';
import { assertDailyLimit, incrementUsage } from '../../lib/usage.js';
import { localDateTimeToUtc, utcToLocalHHmm, formatMonthDay } from '../../lib/time.js';
import { User } from '../users/user.model.js';
import { getOwnedClient } from '../clients/clients.service.js';
import * as propertiesService from '../properties/properties.service.js';
import type { PropertyDoc } from '../properties/property.model.js';
import { geoService, type MatrixNode } from '../geo/geo.service.js';
import { Tour, type TourDoc, type TourStopDoc } from './tour.model.js';
import { nodeKeysFor, toRoutingInput } from './tours.routing-adapter.js';
import { assertStopTransition, assertTourMutable, assertTransition, deriveStatusAfterStopUpdate } from './tours.status.js';

export type OptimizationSummary = {
  method: OptimizeResult['method'];
  feasible: boolean;
  savedDriveMinutes: number;
  savedMiles: number;
  driveMinutes: number;
  baselineDriveMinutes: number;
  googleCalls: { matrixElements: number; routes: number };
  durationMs: number;
};

export type ListToursQuery = { from?: string; to?: string; status?: string[]; page: number; limit: number };

function computeTrafficAware(tour: TourDoc): boolean {
  return env.ROUTES_TRAFFIC_AWARE && tour.startAt.getTime() > Date.now();
}

async function getOwnedTour(agentId: Types.ObjectId | string, id: string): Promise<TourDoc> {
  if (!isValidObjectId(id)) throw new AppError('NOT_FOUND', 'Not found');
  const tour = await Tour.findOne({ _id: id, agentId });
  if (!tour) throw new AppError('NOT_FOUND', 'Not found');
  return tour;
}

export async function listTours(agentId: Types.ObjectId | string, q: ListToursQuery): Promise<Paginated<TourDoc>> {
  const filter: Record<string, unknown> = { agentId };
  if (q.from || q.to) {
    filter.localDate = {};
    if (q.from) (filter.localDate as Record<string, string>).$gte = q.from;
    if (q.to) (filter.localDate as Record<string, string>).$lte = q.to;
  }
  if (q.status?.length) filter.status = { $in: q.status };
  return paginate(Tour, filter, q, { startAt: 1 });
}

async function buildStops(
  agentId: Types.ObjectId | string,
  input: SharedStopInput[],
  existing: TourStopDoc[],
  prefs: { defaultShowingMinutes: number },
  tour: { localDate: string; timezone: string },
): Promise<TourStopDoc[]> {
  if (input.length < 1 || input.length > env.MAX_STOPS_PER_TOUR) {
    throw new AppError('TOO_MANY_STOPS', `A tour can have at most ${env.MAX_STOPS_PER_TOUR} stops`);
  }
  if (new Set(input.map((s) => s.propertyId)).size !== input.length) {
    throw new AppError('VALIDATION_ERROR', 'A property can only appear once in a tour');
  }

  const existingByStopId = new Map(existing.map((s) => [s._id!.toString(), s]));
  const existingPropertyIds = new Set(existing.map((s) => s.propertyId.toString()));

  const newPropertyIds = input.filter((s) => !existingPropertyIds.has(s.propertyId)).map((s) => s.propertyId);
  const existingPropertyIdsInInput = input.filter((s) => existingPropertyIds.has(s.propertyId)).map((s) => s.propertyId);

  const [newProps, ownedExistingProps] = await Promise.all([
    newPropertyIds.length ? propertiesService.getOwnedMany(agentId, newPropertyIds, { allowArchived: false }) : new Map(),
    existingPropertyIdsInInput.length
      ? propertiesService.getOwnedMany(agentId, existingPropertyIdsInInput, { allowArchived: true })
      : new Map(),
  ]);
  const properties = new Map<string, PropertyDoc>([...newProps, ...ownedExistingProps]);

  return input.map((stopInput, entryIndex) => {
    const property = properties.get(stopInput.propertyId)!;
    const carriedOver = stopInput.stopId ? existingByStopId.get(stopInput.stopId) : undefined;
    const durationMinutes = stopInput.durationMinutes ?? prefs.defaultShowingMinutes;

    let window: { from: Date; to: Date } | null = null;
    if (stopInput.window) {
      const from = localDateTimeToUtc(tour.localDate, stopInput.window.from, tour.timezone);
      const to = localDateTimeToUtc(tour.localDate, stopInput.window.to, tour.timezone);
      if (from >= to || to.getTime() - from.getTime() < durationMinutes * 60_000) {
        throw new AppError('INVALID_WINDOW', 'The showing window is too short or invalid');
      }
      window = { from, to };
    }

    return {
      _id: carriedOver?._id,
      propertyId: property._id,
      entryIndex,
      propertySnapshot: {
        formattedAddress: property.location.formattedAddress,
        label: property.label ?? null,
        point: property.location.point,
      },
      durationMinutes,
      window,
      plannedArrivalAt: null,
      plannedStartAt: null,
      plannedEndAt: null,
      waitMinutes: 0,
      driveSecondsFromPrev: null,
      distanceMetersFromPrev: null,
      status: carriedOver?.status ?? 'pending',
      statusChangedAt: carriedOver?.statusChangedAt ?? null,
      showingRequest: carriedOver?.showingRequest ?? { status: 'not_requested', channel: null, updatedAt: null },
      agentNotes: carriedOver?.agentNotes ?? null,
    } as TourStopDoc;
  });
}

export async function createTour(agentId: Types.ObjectId | string, input: TourCreateInput): Promise<TourDoc> {
  const user = await User.findById(agentId);
  if (!user) throw new AppError('UNAUTHORIZED', 'Not authenticated');

  const returnToStart = input.returnToStart ?? user.preferences.returnToStartDefault;
  const bufferMinutes = input.bufferMinutes ?? user.preferences.bufferMinutes;

  let startLocation;
  if (input.startLocation) {
    startLocation = await geoService.resolvePlace(input.startLocation);
  } else if (user.preferences.startLocation) {
    startLocation = user.preferences.startLocation;
  } else {
    throw new AppError('VALIDATION_ERROR', 'A start location is required', {
      issues: [{ path: 'startLocation', message: 'Set a start location in preferences or provide one' }],
    });
  }

  const client = input.clientId ? await getOwnedClient(agentId, input.clientId) : null;
  const timezone = user.timezone;
  const stops = await buildStops(agentId, input.stops, [], user.preferences, { localDate: input.localDate, timezone });
  const startAt = localDateTimeToUtc(input.localDate, input.startTime, timezone);
  const title = input.title ?? (client ? `Tour with ${client.fullName}` : `Tour on ${formatMonthDay(startAt, timezone)}`);

  return Tour.create({
    agentId,
    clientId: client?._id ?? null,
    title,
    localDate: input.localDate,
    timezone,
    startAt,
    startLocation,
    returnToStart,
    bufferMinutes,
    status: 'draft',
    orderMode: 'entry',
    stops,
    needsRecompute: true,
    feasible: true,
    violations: [],
    mileage: { overrideMiles: null },
  });
}

export async function getTour(agentId: Types.ObjectId | string, id: string): Promise<TourDoc> {
  return getOwnedTour(agentId, id);
}

export async function updateTour(agentId: Types.ObjectId | string, id: string, input: TourUpdateInput): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTourMutable(tour, input);

  let scheduleAffectingChange = false;
  let matrixAffectingChange = false;

  if (input.localDate !== undefined) {
    tour.localDate = input.localDate;
    scheduleAffectingChange = true;
  }
  if (input.startTime !== undefined || input.localDate !== undefined) {
    const hhmm = input.startTime ?? utcToLocalHHmm(tour.startAt, tour.timezone);
    tour.startAt = localDateTimeToUtc(tour.localDate, hhmm, tour.timezone);
    scheduleAffectingChange = true;
  }
  if (input.bufferMinutes !== undefined) {
    tour.bufferMinutes = input.bufferMinutes;
    scheduleAffectingChange = true;
  }
  if (input.returnToStart !== undefined) {
    tour.returnToStart = input.returnToStart;
    scheduleAffectingChange = true;
  }
  if (input.clientId !== undefined) {
    const client = input.clientId ? await getOwnedClient(agentId, input.clientId) : null;
    tour.clientId = client?._id ?? null;
  }
  if (input.title !== undefined) tour.title = input.title;
  if (input.startLocation !== undefined) {
    tour.startLocation = await geoService.resolvePlace(input.startLocation);
    matrixAffectingChange = true;
  }

  if (matrixAffectingChange) {
    tour.needsRecompute = true;
  } else if (scheduleAffectingChange) {
    await recomputeIfPossible(agentId, tour);
  }

  await tour.save();
  return tour;
}

/** Re-runs the schedule on the existing matrix when it's still valid and traffic isn't time-sensitive. */
async function recomputeIfPossible(agentId: Types.ObjectId | string, tour: TourDoc): Promise<void> {
  const keys = nodeKeysFor(tour);
  const sameNodes = tour.routeMatrix && arraysEqual(tour.routeMatrix.nodeKeys, keys);
  if (!sameNodes) {
    tour.needsRecompute = true;
    return;
  }
  if (env.ROUTES_TRAFFIC_AWARE && tour.routeMatrix!.departureTime.getTime() !== tour.startAt.getTime()) {
    tour.needsRecompute = true;
    return;
  }
  const input = toRoutingInput(tour, tour.routeMatrix!);
  const order = tour.orderMode === 'optimized' ? optimize(input).order : tour.stops.map((s) => s._id!.toString());
  const schedule = buildSchedule(input, order);
  const metrics = computeMetrics(input, schedule);
  applySchedule(tour, schedule, metrics, tour.orderMode, tour.routeMatrix!.trafficAware);
}

function arraysEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export async function replaceStops(agentId: Types.ObjectId | string, id: string, stops: SharedStopInput[]): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTourMutable(tour);

  const user = await User.findById(agentId);
  const newStops = await buildStops(agentId, stops, tour.stops, user!.preferences, {
    localDate: tour.localDate,
    timezone: tour.timezone,
  });
  tour.stops = newStops as unknown as TourDoc['stops'];
  tour.needsRecompute = true;
  tour.status = tour.status === 'scheduled' ? 'draft' : tour.status;
  tour.orderMode = 'entry';

  const keys = nodeKeysFor(tour);
  if (tour.routeMatrix && arraysEqual(tour.routeMatrix.nodeKeys, keys)) {
    const input = toRoutingInput(tour, tour.routeMatrix);
    const order = tour.stops.map((s) => s._id!.toString());
    const schedule = buildSchedule(input, order);
    const metrics = computeMetrics(input, schedule);
    applySchedule(tour, schedule, metrics, 'entry', tour.routeMatrix.trafficAware);
  }

  await tour.save();
  return tour;
}

function matrixNodesFor(tour: TourDoc): MatrixNode[] {
  const byEntry = [...tour.stops].sort((a, b) => a.entryIndex - b.entryIndex);
  return [
    { lat: tour.startLocation.point.coordinates[1]!, lng: tour.startLocation.point.coordinates[0]!, label: tour.startLocation.formattedAddress },
    ...byEntry.map((s) => ({
      lat: s.propertySnapshot.point.coordinates[1]!,
      lng: s.propertySnapshot.point.coordinates[0]!,
      label: s.propertySnapshot.formattedAddress,
    })),
  ];
}

async function ensureMatrix(
  agentId: Types.ObjectId | string,
  tour: TourDoc,
): Promise<{ matrix: NonNullable<TourDoc['routeMatrix']>; googleElements: number }> {
  const keys = nodeKeysFor(tour);
  const sameNodes = tour.routeMatrix && arraysEqual(tour.routeMatrix.nodeKeys, keys);
  const reusable = sameNodes && (!env.ROUTES_TRAFFIC_AWARE || tour.routeMatrix!.departureTime.getTime() === tour.startAt.getTime());
  if (reusable) return { matrix: tour.routeMatrix!, googleElements: 0 };

  const trafficAware = computeTrafficAware(tour);
  const departureTime = trafficAware ? tour.startAt : undefined;
  const { durationsSec, distancesM, elements } = await geoService.getMatrix(agentId, matrixNodesFor(tour), {
    trafficAware,
    departureTime,
  });
  tour.routeMatrix = {
    nodeKeys: keys,
    durationsSec,
    distancesM,
    departureTime: departureTime ?? tour.startAt,
    trafficAware,
    computedAt: new Date(),
  };
  return { matrix: tour.routeMatrix, googleElements: elements };
}

function applySchedule(
  tour: TourDoc,
  schedule: ReturnType<typeof buildSchedule>,
  metrics: RoutingMetrics,
  orderMode: TourDoc['orderMode'],
  trafficAware: boolean,
): void {
  const byId = new Map(tour.stops.map((s) => [s._id!.toString(), s]));
  const scheduledById = new Map(schedule.stops.map((s) => [s.id, s]));

  const reordered = schedule.order.map((id) => byId.get(id)!);
  for (const s of reordered) {
    const sched = scheduledById.get(s._id!.toString())!;
    s.plannedArrivalAt = new Date(sched.arrivalMs);
    s.plannedStartAt = new Date(sched.startMs);
    s.plannedEndAt = new Date(sched.endMs);
    s.waitMinutes = Math.round(sched.waitSec / 60);
    s.driveSecondsFromPrev = sched.driveSecFromPrev;
    s.distanceMetersFromPrev = sched.distanceMFromPrev;
  }

  tour.stops = reordered as unknown as TourDoc['stops'];
  tour.orderMode = orderMode;
  tour.endAt = new Date(schedule.endMs);
  tour.feasible = schedule.feasible;
  tour.violations = schedule.violations.map((v) => ({
    stopId: v.stopId,
    kind: v.kind,
    lateMinutes: Math.round(v.lateSec / 60),
  })) as unknown as TourDoc['violations'];
  tour.metrics = {
    driveSeconds: metrics.driveSeconds,
    distanceMeters: metrics.distanceMeters,
    baselineDriveSeconds: metrics.baselineDriveSeconds,
    baselineDistanceMeters: metrics.baselineDistanceMeters,
    savedDriveSeconds: metrics.savedDriveSeconds,
    savedDistanceMeters: metrics.savedDistanceMeters,
    showingsCount: reordered.filter((s) => s.status !== 'skipped').length,
    computedAt: new Date(),
    trafficAware,
  };
  tour.needsRecompute = false;
}

async function refreshPolyline(agentId: Types.ObjectId | string, tour: TourDoc): Promise<void> {
  const start = { lat: tour.startLocation.point.coordinates[1]!, lng: tour.startLocation.point.coordinates[0]! };
  const stopPoints = tour.stops.map((s) => ({
    lat: s.propertySnapshot.point.coordinates[1]!,
    lng: s.propertySnapshot.point.coordinates[0]!,
  }));
  const points = [start, ...stopPoints, ...(tour.returnToStart ? [start] : [])];
  const trafficAware = computeTrafficAware(tour);
  tour.polyline = await geoService.getPolyline(agentId, points, {
    trafficAware,
    departureTime: trafficAware ? tour.startAt : undefined,
  });
}

export async function optimizeTour(
  agentId: Types.ObjectId | string,
  id: string,
): Promise<{ tour: TourDoc; summary: OptimizationSummary }> {
  const startedAt = Date.now();
  const tour = await getOwnedTour(agentId, id);
  assertTourMutable(tour);
  await assertDailyLimit(agentId, 'optimize', env.OPTIMIZE_DAILY_LIMIT);

  const { matrix, googleElements } = await ensureMatrix(agentId, tour);
  const input = toRoutingInput(tour, matrix);
  const result = optimize(input);
  const metrics = computeMetrics(input, result);
  applySchedule(tour, result, metrics, 'optimized', matrix.trafficAware);

  let routesCalls = 0;
  try {
    await refreshPolyline(agentId, tour);
    routesCalls = tour.polyline ? 1 : 0;
  } catch {
    // polyline failures never block saving the schedule
  }

  await incrementUsage(agentId, 'optimize');
  await tour.save();

  return {
    tour,
    summary: {
      method: result.method,
      feasible: result.feasible,
      savedDriveMinutes: Math.round(metrics.savedDriveSeconds / 60),
      savedMiles: metrics.savedDistanceMeters / 1609.344,
      driveMinutes: Math.round(metrics.driveSeconds / 60),
      baselineDriveMinutes: Math.round(metrics.baselineDriveSeconds / 60),
      googleCalls: { matrixElements: googleElements, routes: routesCalls },
      durationMs: Date.now() - startedAt,
    },
  };
}

export async function setManualOrder(agentId: Types.ObjectId | string, id: string, stopIds: string[]): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTourMutable(tour);

  const currentIds = tour.stops.map((s) => s._id!.toString());
  const isPermutation = stopIds.length === currentIds.length && new Set(stopIds).size === currentIds.length && stopIds.every((sid) => currentIds.includes(sid));
  if (!isPermutation) throw new AppError('VALIDATION_ERROR', 'stopIds must list every stop in the tour exactly once');

  const { matrix } = await ensureMatrix(agentId, tour);
  const input = toRoutingInput(tour, matrix);
  const schedule = buildSchedule(input, stopIds);
  const metrics = computeMetrics(input, schedule);
  applySchedule(tour, schedule, metrics, 'manual', matrix.trafficAware);

  try {
    await refreshPolyline(agentId, tour);
  } catch {
    // non-critical
  }

  await tour.save();
  return tour;
}

export async function scheduleTour(agentId: Types.ObjectId | string, id: string, acknowledgeViolations: boolean): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  if (tour.needsRecompute) throw new AppError('TOUR_NOT_READY', 'Optimize the route before scheduling');
  if (!tour.feasible && !acknowledgeViolations) {
    throw new AppError('TOUR_NOT_READY', 'This tour has schedule violations that need to be acknowledged');
  }
  assertTransition(tour.status, 'scheduled');
  tour.status = 'scheduled';
  await tour.save();
  return tour;
}

export async function startTour(agentId: Types.ObjectId | string, id: string): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTransition(tour.status, 'in_progress');
  tour.status = 'in_progress';
  await tour.save();
  return tour;
}

export async function completeTour(agentId: Types.ObjectId | string, id: string): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTransition(tour.status, 'completed');
  tour.status = 'completed';
  tour.completedAt = new Date();
  await tour.save();
  return tour;
}

export async function cancelTour(agentId: Types.ObjectId | string, id: string): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  assertTransition(tour.status, 'cancelled');
  tour.status = 'cancelled';
  tour.cancelledAt = new Date();
  await tour.save();
  return tour;
}

export async function deleteTour(agentId: Types.ObjectId | string, id: string): Promise<void> {
  const tour = await getOwnedTour(agentId, id);
  if (tour.status !== 'draft' && tour.status !== 'cancelled') {
    throw new AppError('TOUR_NOT_EDITABLE', 'Only draft or cancelled tours can be deleted');
  }
  await tour.deleteOne();
}

export async function updateStop(
  agentId: Types.ObjectId | string,
  tourId: string,
  stopId: string,
  input: UpdateStopInput,
): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, tourId);
  assertTourMutable(tour, input);

  const stop = tour.stops.find((s) => s._id!.toString() === stopId);
  if (!stop) throw new AppError('NOT_FOUND', 'Not found');

  if (input.status !== undefined) {
    assertStopTransition(stop.status, input.status);
    stop.status = input.status;
    stop.statusChangedAt = new Date();
  }
  if (input.agentNotes !== undefined) stop.agentNotes = input.agentNotes;
  if (input.showingRequest !== undefined) {
    stop.showingRequest = {
      status: input.showingRequest.status,
      channel: input.showingRequest.channel ?? stop.showingRequest.channel ?? null,
      updatedAt: new Date(),
    };
  }

  if (input.status !== undefined) {
    const nextTourStatus = deriveStatusAfterStopUpdate(tour);
    if (nextTourStatus !== tour.status) {
      tour.status = nextTourStatus;
      if (nextTourStatus === 'completed') tour.completedAt = new Date();
    }
  }

  await tour.save();
  return tour;
}

export async function setMileageOverride(agentId: Types.ObjectId | string, id: string, overrideMiles: number | null): Promise<TourDoc> {
  const tour = await getOwnedTour(agentId, id);
  if (tour.status !== 'completed') throw new AppError('TOUR_NOT_EDITABLE', 'Mileage can only be adjusted for completed tours');
  tour.mileage.overrideMiles = overrideMiles;
  await tour.save();
  return tour;
}

export async function onPropertyLocationChanged(
  agentId: Types.ObjectId | string,
  propertyId: string,
  snapshot: PropertyDoc['location'],
): Promise<number> {
  const tours = await Tour.find({ agentId, status: { $in: ['draft', 'scheduled'] }, 'stops.propertyId': propertyId });
  for (const tour of tours) {
    for (const stop of tour.stops) {
      if (stop.propertyId.toString() === propertyId) {
        stop.propertySnapshot.formattedAddress = snapshot.formattedAddress;
        stop.propertySnapshot.point = snapshot.point as unknown as TourStopDoc['propertySnapshot']['point'];
      }
    }
    tour.needsRecompute = true;
    if (tour.status === 'scheduled') tour.status = 'draft';
    await tour.save();
  }
  return tours.length;
}

export async function completePastTours(now: Date): Promise<number> {
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const sixHoursAgo = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  const result = await Tour.updateMany(
    {
      $or: [
        { status: 'scheduled', endAt: { $lt: twoHoursAgo } },
        { status: 'in_progress', endAt: { $lt: sixHoursAgo } },
      ],
    },
    { status: 'completed', completedAt: now },
  );
  return result.modifiedCount;
}

propertiesService.onPropertyLocationChanged(onPropertyLocationChanged);
