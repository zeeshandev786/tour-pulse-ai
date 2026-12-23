import type { RoutingInput } from '@tourpulse/shared';
import { endOfLocalDayUtc } from '../../lib/time.js';
import type { TourDoc } from './tour.model.js';

/** Matrix node order is keyed by entryIndex, not visiting order, so a saved matrix survives reordering. */
export function nodeKeysFor(tour: TourDoc): string[] {
  const byEntry = [...tour.stops].sort((a, b) => a.entryIndex - b.entryIndex);
  return ['start', ...byEntry.map((s) => `prop:${s.propertyId.toString()}`)];
}

export function toRoutingInput(tour: TourDoc, matrix: { nodeKeys: string[]; durationsSec: number[][]; distancesM: number[][] }): RoutingInput {
  return {
    startAtMs: tour.startAt.getTime(),
    bufferSec: tour.bufferMinutes * 60,
    returnToStart: tour.returnToStart,
    durationsSec: matrix.durationsSec,
    distancesM: matrix.distancesM,
    stops: tour.stops.map((stop) => ({
      id: stop._id!.toString(),
      nodeIndex: matrix.nodeKeys.indexOf(`prop:${stop.propertyId.toString()}`),
      entryIndex: stop.entryIndex,
      durationSec: stop.durationMinutes * 60,
      window: stop.window ? { fromMs: stop.window.from.getTime(), toMs: stop.window.to.getTime() } : null,
    })),
    latestEndMs: endOfLocalDayUtc(tour.localDate, tour.timezone).getTime(),
  };
}
