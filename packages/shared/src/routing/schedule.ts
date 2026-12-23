import type { RoutingInput, ScheduleResult, ScheduledStop, Violation } from './types.js';
import { assertSquareMatrix, assertValidOrder } from './validate.js';

export type BuildScheduleOpts = {
  // Recompute from the k-th stop onward (Order 2 "running late"); Order 1 only needs fromIndex = 0,
  // so stops before it are simply not supported yet — see 06_routing_engine.md §2.
  fromIndex?: number;
  fromTimeMs?: number;
};

/** Computes arrival/start/end times, drive legs and window violations for a fixed visiting order. */
export function buildSchedule(input: RoutingInput, order: string[], opts: BuildScheduleOpts = {}): ScheduleResult {
  assertSquareMatrix(input);
  assertValidOrder(input, order);

  const byId = new Map(input.stops.map((stop) => [stop.id, stop]));
  const D = input.durationsSec;
  const M = input.distancesM;

  let t = opts.fromTimeMs ?? input.startAtMs;
  let prev = 0;
  const stops: ScheduledStop[] = [];
  const violations: Violation[] = [];
  let driveSec = 0;
  let distanceM = 0;
  let totalLateSec = 0;

  for (const stopId of order) {
    const stop = byId.get(stopId)!;
    const drive = D[prev]![stop.nodeIndex]!;
    const dist = M[prev]![stop.nodeIndex]!;
    const arrivalMs = t + drive * 1000;
    const earliestStartMs = arrivalMs + input.bufferSec * 1000;
    const startMs = stop.window ? Math.max(earliestStartMs, stop.window.fromMs) : earliestStartMs;
    const waitSec = (startMs - earliestStartMs) / 1000;
    const endMs = startMs + stop.durationSec * 1000;
    const lateSec = stop.window ? Math.max(0, endMs - stop.window.toMs) / 1000 : 0;

    if (lateSec > 0) {
      violations.push({ kind: 'window_start_after_close', stopId: stop.id, lateSec });
      totalLateSec += lateSec;
    }

    stops.push({
      id: stop.id,
      arrivalMs,
      startMs,
      endMs,
      waitSec,
      driveSecFromPrev: drive,
      distanceMFromPrev: dist,
      lateSec,
    });

    driveSec += drive;
    distanceM += dist;
    t = endMs;
    prev = stop.nodeIndex;
  }

  const returnDriveSec = input.returnToStart ? D[prev]![0]! : 0;
  const returnDistanceM = input.returnToStart ? M[prev]![0]! : 0;
  driveSec += returnDriveSec;
  distanceM += returnDistanceM;
  const endMs = t + returnDriveSec * 1000;

  if (input.latestEndMs != null && endMs > input.latestEndMs) {
    violations.push({ kind: 'past_midnight', stopId: null, lateSec: (endMs - input.latestEndMs) / 1000 });
  }

  const suggestedStartAtMs = input.startAtMs + (stops[0]?.waitSec ?? 0) * 1000;

  return {
    order,
    stops,
    returnDriveSec,
    returnDistanceM,
    endMs,
    driveSec,
    distanceM,
    totalLateSec,
    feasible: violations.length === 0,
    violations,
    suggestedStartAtMs,
  };
}
