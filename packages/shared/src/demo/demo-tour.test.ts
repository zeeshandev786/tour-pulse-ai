import { describe, expect, it } from 'vitest';
import { buildDemoInput } from './demo-tour.js';
import { optimize } from '../routing/optimizer.js';
import { buildSchedule } from '../routing/schedule.js';
import { orderByEntry } from '../routing/helpers.js';
import { computeMetrics } from '../routing/metrics.js';

describe('demo tour', () => {
  it('optimizes the zigzag entry order into A, C, D, B and saves at least 18 minutes', () => {
    const { input } = buildDemoInput();

    const entrySchedule = buildSchedule(input, orderByEntry(input.stops));
    expect(entrySchedule.driveSec / 60).toBeCloseTo(58.5, 0);

    const result = optimize(input);
    expect(result.order).toEqual(['B', 'D', 'C', 'A']);
    expect(result.driveSec / 60).toBeCloseTo(39.5, 0);

    const metrics = computeMetrics(input, result);
    expect(metrics.savedDriveSeconds / 60).toBeGreaterThanOrEqual(18);
  });
});
