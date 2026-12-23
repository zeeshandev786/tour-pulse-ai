import type { RoutingInput, ScheduleResult } from './types.js';
import { buildSchedule } from './schedule.js';
import { orderByEntry } from './helpers.js';

export type RoutingMetrics = {
  driveSeconds: number;
  distanceMeters: number;
  baselineDriveSeconds: number;
  baselineDistanceMeters: number;
  savedDriveSeconds: number;
  savedDistanceMeters: number;
};

export function computeMetrics(input: RoutingInput, actual: ScheduleResult): RoutingMetrics {
  const baseline = buildSchedule(input, orderByEntry(input.stops));
  return {
    driveSeconds: actual.driveSec,
    distanceMeters: actual.distanceM,
    baselineDriveSeconds: baseline.driveSec,
    baselineDistanceMeters: baseline.distanceM,
    savedDriveSeconds: Math.max(0, baseline.driveSec - actual.driveSec),
    savedDistanceMeters: Math.max(0, baseline.distanceM - actual.distanceM),
  };
}
