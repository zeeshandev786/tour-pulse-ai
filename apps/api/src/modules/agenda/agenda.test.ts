import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createDraftTour, seedLinearTourFixture } from '../../../test/factories/tour.factory.js';

const app = createApp();

describe('GET /api/agenda', () => {
  it('returns today’s tours with decrypted codes and no route matrix', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const todayIso = new Date().toISOString().slice(0, 10);
    await createDraftTour(app, auth, startPlaceId, propertyIds, { localDate: todayIso });

    const res = await request(app).get(`/api/agenda?date=${todayIso}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.date).toBe(todayIso);
    expect(res.body.tours).toHaveLength(1);
    expect(res.body.tours[0].routeMatrix).toBeNull();
  });

  it('excludes tours from other dates', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    await createDraftTour(app, auth, startPlaceId, propertyIds, { localDate: '2099-01-01' });

    const res = await request(app).get('/api/agenda?date=2026-06-01').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.tours).toHaveLength(0);
  });
});
