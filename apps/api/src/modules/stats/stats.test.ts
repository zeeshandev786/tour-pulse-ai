import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { DateTime } from 'luxon';
import { createApp } from '../../app.js';
import { completeTourOn, createDraftTour, seedLinearTourFixture } from '../../../test/factories/tour.factory.js';

const app = createApp();

describe('GET /api/stats/summary', () => {
  it('sums driving and savings across completed tours only', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const draft = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await completeTourOn(app, auth, draft.body.id, '2026-06-15');

    const res = await request(app).get('/api/stats/summary?period=all').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.toursCount).toBe(1);
    expect(res.body.showingsCount).toBe(3);
    expect(res.body.savedDriveMinutes).toBeGreaterThan(0);
  });

  it('returns zeros for a period with no completed tours', async () => {
    const { auth } = await seedLinearTourFixture(app);
    const res = await request(app).get('/api/stats/summary?period=week').set(auth);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ toursCount: 0, showingsCount: 0, driveMinutes: 0, milesDriven: 0 });
  });
});

describe('GET /api/stats/monthly', () => {
  it('fills months with no data as zeros', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const draft = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await completeTourOn(app, auth, draft.body.id, new Date().toISOString().slice(0, 10));

    const res = await request(app).get('/api/stats/monthly?months=6').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(6);
    const thisMonth = res.body.items[res.body.items.length - 1];
    expect(thisMonth.toursCount).toBe(1);
    expect(res.body.items[0].toursCount).toBe(0);
  });
});

describe('period comparison and insights', () => {
  async function twoCompletedTours() {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const today = new Date().toISOString().slice(0, 10);
    const lastMonth = DateTime.fromISO(today).minus({ months: 1 }).startOf('month').plus({ days: 10 }).toISODate()!;
    for (const date of [today, lastMonth]) {
      const draft = await createDraftTour(app, auth, startPlaceId, propertyIds);
      await completeTourOn(app, auth, draft.body.id, date);
    }
    return { auth, today, lastMonth };
  }

  it('summary includes the previous period, null for all-time', async () => {
    const { auth } = await twoCompletedTours();
    const month = await request(app).get('/api/stats/summary?period=month').set(auth);
    expect(month.body.toursCount).toBe(1);
    expect(month.body.previous.toursCount).toBe(1);
    const all = await request(app).get('/api/stats/summary?period=all').set(auth);
    expect(all.body.toursCount).toBe(2);
    expect(all.body.previous).toBeNull();
  });

  it('insights break travel down by day, weekday and property', async () => {
    const { auth, today } = await twoCompletedTours();
    const res = await request(app).get('/api/stats/insights?period=month').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.granularity).toBe('day');
    expect(res.body.series.find((b: { key: string }) => b.key === today).tours).toBe(1);
    expect(res.body.series.reduce((n: number, b: { tours: number }) => n + b.tours, 0)).toBe(1);
    expect(res.body.byWeekday).toHaveLength(7);
    expect(res.body.longestTour.miles).toBeGreaterThan(0);

    const year = await request(app).get('/api/stats/insights?period=all').set(auth);
    expect(year.body.granularity).toBe('month');
    expect(year.body.series.reduce((n: number, b: { tours: number }) => n + b.tours, 0)).toBe(2);
  });
});
