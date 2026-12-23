import { describe, expect, it } from 'vitest';
import { optimize } from '../optimizer.js';
import { buildSchedule } from '../schedule.js';
import { baseInput, stop } from './test-helpers.js';
import type { RoutingInput, TimeWindow } from '../types.js';

// Deterministic PRNG (mulberry32) so a failure is reproducible across CI runs.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function* permutations<T>(items: T[]): Generator<T[]> {
  // Heap's algorithm, iterative.
  const n = items.length;
  const arr = [...items];
  const c = new Array(n).fill(0);
  yield [...arr];
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      const swapWith = i % 2 === 0 ? 0 : c[i];
      [arr[i], arr[swapWith]] = [arr[swapWith]!, arr[i]!];
      yield [...arr];
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
}

function scoreTuple(input: RoutingInput, order: string[]): [number, number, number, number[]] {
  const schedule = buildSchedule(input, order);
  const entrySeq = order.map((id) => input.stops.find((s) => s.id === id)!.entryIndex);
  return [schedule.totalLateSec, schedule.driveSec, schedule.endMs, entrySeq];
}

function compareTuples(a: ReturnType<typeof scoreTuple>, b: ReturnType<typeof scoreTuple>): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  if (a[2] !== b[2]) return a[2] - b[2];
  for (let i = 0; i < a[3].length; i++) {
    if (a[3][i] !== b[3][i]) return a[3][i]! - b[3][i]!;
  }
  return 0;
}

describe('T9 — property: optimize matches brute force over 300 random instances', () => {
  it('always finds the objective-optimal order', () => {
    const rand = mulberry32(20260928);
    const randInt = (max: number) => Math.floor(rand() * max);

    for (let iter = 0; iter < 300; iter++) {
      const n = 1 + randInt(8); // 1..8
      const points: [number, number][] = Array.from({ length: n + 1 }, () => [rand() * 20, rand() * 20]);
      const durationsSec = points.map((a) => points.map((b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 60)));

      const buffer = [0, 300, 600][randInt(3)]!;
      const returnToStart = rand() < 0.5;
      const stops = Array.from({ length: n }, (_, i) => {
        const durationSec = [600, 1200, 1800][randInt(3)]!;
        let window: TimeWindow | null = null;
        if (rand() < 0.4) {
          const fromSec = randInt(7200);
          const toSec = fromSec + durationSec + randInt(3600);
          window = { fromMs: fromSec * 1000, toMs: toSec * 1000 };
        }
        return stop(`S${i}`, i + 1, i, { durationSec, window });
      });

      const input = baseInput({
        durationsSec,
        distancesM: durationsSec,
        bufferSec: buffer,
        returnToStart,
        stops,
      });

      let bestBruteForce: ReturnType<typeof scoreTuple> | null = null;
      for (const perm of permutations(stops.map((s) => s.id))) {
        const candidate = scoreTuple(input, perm);
        if (!bestBruteForce || compareTuples(candidate, bestBruteForce) < 0) bestBruteForce = candidate;
      }

      const result = optimize(input);
      const actual = scoreTuple(input, result.order);

      expect(compareTuples(actual, bestBruteForce!)).toBe(0);
    }
  }, 60_000);
});
