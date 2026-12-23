import type { Types } from 'mongoose';
import { metersToMiles, secondsToMinutes } from '@tourpulse/shared';
import { toLocationDTO } from '../../lib/location.mapper.js';
import { utcToLocalHHmm } from '../../lib/time.js';
import * as propertiesService from '../properties/properties.service.js';
import { toPropertySummaryDTO } from '../properties/properties.mapper.js';
import { getOwnedClient } from '../clients/clients.service.js';
import { toClientDTO } from '../clients/clients.mapper.js';
import type { PropertyDoc } from '../properties/property.model.js';
import type { TourDoc, TourStopDoc } from './tour.model.js';

function toStopDTO(stop: TourStopDoc, property: PropertyDoc | undefined, tz: string, includeCodes: boolean) {
  const summary = property ? toPropertySummaryDTO(property) : null;
  const codes = includeCodes && property ? propertiesService.revealCodes(property) : null;

  return {
    id: stop._id!.toString(),
    propertyId: stop.propertyId.toString(),
    entryIndex: stop.entryIndex,
    property: {
      label: stop.propertySnapshot.label ?? null,
      formattedAddress: stop.propertySnapshot.formattedAddress,
      lat: stop.propertySnapshot.point.coordinates[1]!,
      lng: stop.propertySnapshot.point.coordinates[0]!,
      hasLockbox: summary?.hasLockbox ?? false,
      hasGate: summary?.hasGate ?? false,
      ...(codes ? { lockboxCode: codes.lockboxCode, gateCode: codes.gateCode } : {}),
      showingInstructions: property?.showingInstructions ?? null,
      listingAgent: summary?.listingAgent ?? null,
      archived: summary?.archived ?? false,
    },
    durationMinutes: stop.durationMinutes,
    window: stop.window ? { from: utcToLocalHHmm(stop.window.from, tz), to: utcToLocalHHmm(stop.window.to, tz) } : null,
    plannedArrivalAt: stop.plannedArrivalAt?.toISOString() ?? null,
    plannedStartAt: stop.plannedStartAt?.toISOString() ?? null,
    plannedEndAt: stop.plannedEndAt?.toISOString() ?? null,
    waitMinutes: stop.waitMinutes,
    driveMinutesFromPrev: stop.driveSecondsFromPrev != null ? secondsToMinutes(stop.driveSecondsFromPrev) : null,
    distanceMilesFromPrev: stop.distanceMetersFromPrev != null ? metersToMiles(stop.distanceMetersFromPrev) : null,
    status: stop.status,
    showingRequest: {
      status: stop.showingRequest.status,
      channel: stop.showingRequest.channel ?? null,
      updatedAt: stop.showingRequest.updatedAt?.toISOString() ?? null,
    },
    agentNotes: stop.agentNotes ?? null,
  };
}

export type TourMapperOpts = { includeCodes: boolean; includeMatrix?: boolean };

export async function toTourDTO(agentId: Types.ObjectId | string, tour: TourDoc, opts: TourMapperOpts) {
  const propertyIds = tour.stops.map((s) => s.propertyId);
  const properties = propertyIds.length
    ? await propertiesService.getOwnedMany(agentId, propertyIds, { allowArchived: true })
    : new Map<string, PropertyDoc>();

  const client = tour.clientId ? toClientDTO(await getOwnedClient(agentId, tour.clientId.toString())) : null;
  const tz = tour.timezone;

  const firstStop = tour.stops[0];
  const suggestedStartAt = firstStop
    ? new Date(tour.startAt.getTime() + firstStop.waitMinutes * 60_000).toISOString()
    : null;

  const plannedMeters = tour.metrics?.distanceMeters ?? null;
  const plannedMiles = plannedMeters != null ? metersToMiles(plannedMeters) : null;
  const effectiveMiles = tour.mileage.overrideMiles ?? plannedMiles;

  return {
    id: tour._id.toString(),
    title: tour.title,
    client,
    localDate: tour.localDate,
    timezone: tour.timezone,
    startTime: utcToLocalHHmm(tour.startAt, tz),
    startAt: tour.startAt.toISOString(),
    endAt: tour.endAt?.toISOString() ?? null,
    suggestedStartAt,
    startLocation: toLocationDTO(tour.startLocation),
    returnToStart: tour.returnToStart,
    bufferMinutes: tour.bufferMinutes,
    status: tour.status,
    orderMode: tour.orderMode,
    needsRecompute: tour.needsRecompute,
    feasible: tour.feasible,
    violations: tour.violations.map((v) => ({ stopId: v.stopId ?? null, kind: v.kind, lateMinutes: v.lateMinutes })),
    stops: tour.stops.map((s) => toStopDTO(s, properties.get(s.propertyId.toString()), tz, opts.includeCodes)),
    metrics: tour.metrics
      ? {
          driveMinutes: secondsToMinutes(tour.metrics.driveSeconds),
          miles: metersToMiles(tour.metrics.distanceMeters),
          baselineDriveMinutes: secondsToMinutes(tour.metrics.baselineDriveSeconds),
          baselineMiles: metersToMiles(tour.metrics.baselineDistanceMeters),
          savedDriveMinutes: secondsToMinutes(tour.metrics.savedDriveSeconds),
          savedMiles: metersToMiles(tour.metrics.savedDistanceMeters),
          showingsCount: tour.metrics.showingsCount,
          trafficAware: tour.metrics.trafficAware,
          computedAt: tour.metrics.computedAt.toISOString(),
        }
      : null,
    polyline: tour.polyline ?? null,
    routeMatrix:
      opts.includeMatrix && tour.routeMatrix
        ? { nodeKeys: tour.routeMatrix.nodeKeys, durationsSec: tour.routeMatrix.durationsSec, distancesM: tour.routeMatrix.distancesM }
        : null,
    mileage: { plannedMiles, overrideMiles: tour.mileage.overrideMiles ?? null, effectiveMiles },
    createdAt: (tour as unknown as { createdAt: Date }).createdAt.toISOString(),
    updatedAt: (tour as unknown as { updatedAt: Date }).updatedAt.toISOString(),
  };
}
export type TourDTO = Awaited<ReturnType<typeof toTourDTO>>;

export async function toTourSummaryDTO(agentId: Types.ObjectId | string, tour: TourDoc) {
  const client = tour.clientId ? toClientDTO(await getOwnedClient(agentId, tour.clientId.toString())) : null;
  const firstStop = tour.stops[0];
  return {
    id: tour._id.toString(),
    title: tour.title,
    client,
    localDate: tour.localDate,
    startTime: utcToLocalHHmm(tour.startAt, tour.timezone),
    startAt: tour.startAt.toISOString(),
    endAt: tour.endAt?.toISOString() ?? null,
    status: tour.status,
    feasible: tour.feasible,
    needsRecompute: tour.needsRecompute,
    stopsCount: tour.stops.length,
    savedDriveMinutes: tour.metrics ? secondsToMinutes(tour.metrics.savedDriveSeconds) : null,
    firstAddress: firstStop?.propertySnapshot.formattedAddress ?? null,
  };
}
export type TourSummaryDTO = Awaited<ReturnType<typeof toTourSummaryDTO>>;
