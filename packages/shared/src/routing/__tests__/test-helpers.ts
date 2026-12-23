import type { RoutingInput, StopInput, TimeWindow } from '../types.js';

/** Builds a (n+1)x(n+1) matrix from 1D coordinates: D[i][j] = |x_i - x_j| * unitSeconds. */
export function matrixFrom1D(xs: number[], unitSeconds = 60): { durationsSec: number[][]; distancesM: number[][] } {
  const durationsSec = xs.map((a) => xs.map((b) => Math.abs(a - b) * unitSeconds));
  const distancesM = xs.map((a) => xs.map((b) => Math.abs(a - b) * 1000));
  return { durationsSec, distancesM };
}

export const MIN = 60_000;

export function stop(
  id: string,
  nodeIndex: number,
  entryIndex: number,
  opts: { durationSec?: number; window?: TimeWindow | null } = {},
): StopInput {
  return {
    id,
    nodeIndex,
    entryIndex,
    durationSec: opts.durationSec ?? 600,
    window: opts.window ?? null,
  };
}

export function baseInput(overrides: Partial<RoutingInput> & Pick<RoutingInput, 'stops'>): RoutingInput {
  return {
    startAtMs: 0, // treated as 13:00 in the spec's test cases
    bufferSec: 0,
    returnToStart: false,
    durationsSec: [],
    distancesM: [],
    latestEndMs: null,
    ...overrides,
  };
}
