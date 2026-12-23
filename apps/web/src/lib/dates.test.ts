import { describe, expect, it } from 'vitest';
import { addDays, addMonths, monthGrid, startOfWeek } from './dates.js';

describe('dates', () => {
  it('addDays crosses month/year and DST without drifting', () => {
    expect(addDays('2026-10-01', 1)).toBe('2026-10-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09'); // US DST start
    expect(addDays('2026-11-01', -1)).toBe('2026-10-31');
  });
  it('startOfWeek returns Monday', () => {
    expect(startOfWeek('2026-10-01')).toBe('2026-09-28'); // Thursday
    expect(startOfWeek('2026-09-28')).toBe('2026-09-28');
    expect(startOfWeek('2026-10-04')).toBe('2026-09-28'); // Sunday
  });
  it('monthGrid covers whole weeks of the month', () => {
    const g = monthGrid('2026-10-15'); // Oct 1 is Thursday, Oct 31 is Saturday
    expect(g).toHaveLength(5);
    expect(g[0]![0]).toBe('2026-09-28');
    expect(g[4]![6]).toBe('2026-11-01');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
});
