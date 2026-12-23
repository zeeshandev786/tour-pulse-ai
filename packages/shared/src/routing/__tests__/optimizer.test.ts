import { describe, expect, it } from 'vitest';
import { optimize } from '../optimizer.js';
import { buildSchedule } from '../schedule.js';
import { computeMetrics } from '../metrics.js';
import { orderByEntry } from '../helpers.js';
import { RoutingInputError } from '../types.js';
import { baseInput, matrixFrom1D, MIN, stop } from './test-helpers.js';

describe('T1 — simple straight line', () => {
  it('visits in the shortest order and saves drive time vs. entry order', () => {
    const xs = [0, 3, 1, 2]; // start, A, B, C
    const input = baseInput({
      ...matrixFrom1D(xs),
      stops: [stop('A', 1, 0), stop('B', 2, 1), stop('C', 3, 2)],
    });

    const result = optimize(input);
    expect(result.order).toEqual(['B', 'C', 'A']);
    expect(result.driveSec).toBe(3 * 60);
    expect(result.method).toBe('exact');
    expect(result.feasible).toBe(true);

    const metrics = computeMetrics(input, result);
    expect(metrics.baselineDriveSeconds).toBe(6 * 60);
    expect(metrics.savedDriveSeconds).toBe(3 * 60);
  });
});

describe('T2 — return to start makes every order cost the same', () => {
  it('breaks the tie by entry order', () => {
    const xs = [0, 5, -5]; // start, A, B
    const input = baseInput({
      ...matrixFrom1D(xs),
      returnToStart: true,
      stops: [stop('A', 1, 0), stop('B', 2, 1)],
    });

    const result = optimize(input);
    expect(result.order).toEqual(['A', 'B']);
    expect(result.driveSec).toBe(20 * 60);
  });
});

describe('T3 — a window forces a farther stop first', () => {
  it('visits B before A to respect the window', () => {
    const xs = [0, 1, 6]; // start, A, B
    const input = baseInput({
      ...matrixFrom1D(xs),
      stops: [stop('A', 1, 0), stop('B', 2, 1, { window: { fromMs: 0, toMs: 20 * MIN } })],
    });

    const result = optimize(input);
    expect(result.order).toEqual(['B', 'A']);
    expect(result.feasible).toBe(true);
    expect(result.method).toBe('exact');

    const b = result.stops.find((s) => s.id === 'B')!;
    expect(b.arrivalMs).toBe(6 * MIN);
    expect(b.endMs).toBe(16 * MIN);
  });
});

describe('T4 — waiting for a window to open', () => {
  it('reports wait time and a later suggested start', () => {
    const xs = [0, 1]; // start, A
    const input = baseInput({
      ...matrixFrom1D(xs),
      stops: [stop('A', 1, 0, { window: { fromMs: 60 * MIN, toMs: 120 * MIN } })],
    });

    const result = optimize(input);
    const a = result.stops[0]!;
    expect(a.arrivalMs).toBe(1 * MIN);
    expect(a.startMs).toBe(60 * MIN);
    expect(a.waitSec).toBe(59 * 60);
    expect(result.suggestedStartAtMs).toBe(59 * MIN);
    expect(result.feasible).toBe(true);
  });
});

describe('T5 — infeasible window falls back to exact_soft', () => {
  it('minimizes lateness instead of respecting the window', () => {
    const xs = [0, 30]; // start, A
    const input = baseInput({
      ...matrixFrom1D(xs),
      stops: [stop('A', 1, 0, { window: { fromMs: 0, toMs: 20 * MIN } })],
    });

    const result = optimize(input);
    expect(result.method).toBe('exact_soft');
    expect(result.feasible).toBe(false);
    expect(result.totalLateSec).toBe(20 * 60);
    expect(result.endMs).toBe(40 * MIN);
  });
});

describe('T6 — buffer applies before every stop', () => {
  it('keeps T1s order and pushes every start out by the buffer', () => {
    const xs = [0, 3, 1, 2];
    const input = baseInput({
      ...matrixFrom1D(xs),
      bufferSec: 5 * 60,
      stops: [stop('A', 1, 0), stop('B', 2, 1), stop('C', 3, 2)],
    });

    const result = optimize(input);
    expect(result.order).toEqual(['B', 'C', 'A']);
    for (const s of result.stops) {
      expect(s.startMs).toBe(s.arrivalMs + 5 * MIN);
    }
    expect(result.endMs).toBe(48 * MIN);
  });
});

describe('T7 — past midnight', () => {
  it('flags a violation when the tour runs past the end of the local day', () => {
    const xs = [0, 40];
    const startAtMs = 0; // treated as 23:30
    const latestEndMs = 30 * MIN - 1; // ~23:59:59.999
    const input = baseInput({
      ...matrixFrom1D(xs),
      startAtMs,
      latestEndMs,
      stops: [stop('A', 1, 0)],
    });

    const result = optimize(input);
    expect(result.violations.some((v) => v.kind === 'past_midnight')).toBe(true);
    expect(result.feasible).toBe(false);
  });
});

describe('T8 — determinism', () => {
  it('gives the same result across repeated calls and stop array orderings', () => {
    const xs = [0, 5, 5, 5]; // A, B, C all equidistant (identical coordinates)
    const stops = [stop('A', 1, 0), stop('B', 2, 1), stop('C', 3, 2)];
    const input = baseInput({ ...matrixFrom1D(xs), stops });
    const shuffled = baseInput({ ...matrixFrom1D(xs), stops: [stops[2]!, stops[0]!, stops[1]!] });

    const first = optimize(input);
    const second = optimize(input);
    const third = optimize(shuffled);

    expect(second.order).toEqual(first.order);
    expect(third.order).toEqual(first.order);
  });
});

describe('T10 — performance at the stop limit', () => {
  it('optimizes 10 stops quickly', () => {
    const n = 10;
    const points: [number, number][] = Array.from({ length: n + 1 }, () => [Math.random() * 20, Math.random() * 20]);
    const durationsSec = points.map((a) => points.map((b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 60)));
    const stops = Array.from({ length: n }, (_, i) => stop(`S${i}`, i + 1, i));
    const input = baseInput({ durationsSec, distancesM: durationsSec, stops });

    const start = performance.now();
    const result = optimize(input);
    const durationMs = performance.now() - start;

    expect(result.order).toHaveLength(n);
    expect(durationMs).toBeLessThan(500); // generous CI margin over the spec's 100ms target
  });
});

describe('T11 — invalid input', () => {
  it('rejects a non-square matrix', () => {
    const input = baseInput({
      durationsSec: [
        [0, 1, 2],
        [1, 0, 2],
        [2, 1, 0],
      ],
      distancesM: [
        [0, 1, 2],
        [1, 0, 2],
        [2, 1, 0],
      ],
      stops: [stop('A', 1, 0), stop('B', 2, 1), stop('C', 3, 2)], // needs a 4x4 matrix
    });
    expect(() => optimize(input)).toThrow(RoutingInputError);
    try {
      optimize(input);
    } catch (err) {
      expect((err as RoutingInputError).code).toBe('INVALID_MATRIX');
    }
  });

  it('rejects an order with a duplicate stop', () => {
    const xs = [0, 1, 2];
    const input = baseInput({ ...matrixFrom1D(xs), stops: [stop('A', 1, 0), stop('B', 2, 1)] });
    expect(() => buildSchedule(input, ['A', 'A'])).toThrow(RoutingInputError);
    try {
      buildSchedule(input, ['A', 'A']);
    } catch (err) {
      expect((err as RoutingInputError).code).toBe('INVALID_ORDER');
    }
  });

  it('rejects more than 12 stops', () => {
    const n = 13;
    const xs = Array.from({ length: n + 1 }, (_, i) => i);
    const stops = Array.from({ length: n }, (_, i) => stop(`S${i}`, i + 1, i));
    const input = baseInput({ ...matrixFrom1D(xs), stops });
    expect(() => optimize(input)).toThrow(RoutingInputError);
    try {
      optimize(input);
    } catch (err) {
      expect((err as RoutingInputError).code).toBe('TOO_MANY_STOPS');
    }
  });
});

describe('T12 — metrics never report negative savings', () => {
  it('clamps to 0 when the manual order is worse than entry order', () => {
    const xs = [0, 1, 10]; // start, A (close), B (far)
    const stops = [stop('A', 1, 0), stop('B', 2, 1)]; // entry order A,B is already optimal
    const input = baseInput({ ...matrixFrom1D(xs), stops });

    const worseOrder = buildSchedule(input, ['B', 'A']); // manual: visit the far one first
    const metrics = computeMetrics(input, worseOrder);

    expect(metrics.savedDriveSeconds).toBe(0);
    expect(metrics.savedDistanceMeters).toBe(0);
  });

  it('matches the baseline built from orderByEntry', () => {
    const stops = [stop('A', 1, 0), stop('B', 2, 1)];
    expect(orderByEntry(stops)).toEqual(['A', 'B']);
  });
});
