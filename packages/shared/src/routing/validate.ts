import { RoutingInputError, type RoutingInput } from './types.js';

const MAX_STOPS_HARD_LIMIT = 12;

/** Matrix must be square and sized stops.length + 1 (node 0 is the start). */
export function assertSquareMatrix(input: RoutingInput): number {
  const size = input.stops.length + 1;
  for (const matrix of [input.durationsSec, input.distancesM]) {
    if (matrix.length !== size || matrix.some((row) => row.length !== size)) {
      throw new RoutingInputError('INVALID_MATRIX', `Route matrix must be square and sized ${size}x${size}`);
    }
  }
  return size;
}

/** order must contain every stop id exactly once. */
export function assertValidOrder(input: RoutingInput, order: string[]): void {
  const ids = input.stops.map((s) => s.id);
  const isPermutation = order.length === ids.length && new Set(order).size === ids.length && order.every((id) => ids.includes(id));
  if (!isPermutation) throw new RoutingInputError('INVALID_ORDER', 'order must contain every stop id exactly once');
}

export function validateInput(input: RoutingInput): void {
  if (input.stops.length > MAX_STOPS_HARD_LIMIT) {
    throw new RoutingInputError('TOO_MANY_STOPS', `At most ${MAX_STOPS_HARD_LIMIT} stops are supported`);
  }
  assertSquareMatrix(input);
  for (const stop of input.stops) {
    if (!stop.window) continue;
    const { fromMs, toMs } = stop.window;
    if (fromMs >= toMs || toMs - fromMs < stop.durationSec * 1000) {
      throw new RoutingInputError('INVALID_WINDOW', `Stop ${stop.id} has an invalid or too-short window`);
    }
  }
}
