import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { User } from '../users/user.model.js';
import { createApp } from '../../app.js';
import { completeTourOn, createDraftTour, seedLinearTourFixture } from '../../../test/factories/tour.factory.js';

const app = createApp();

describe('GET /api/mileage', () => {
  it('reports planned and effective miles, with an override applied', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const draft = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await completeTourOn(app, auth, draft.body.id, '2026-06-15');
    await request(app).patch(`/api/tours/${draft.body.id}/mileage`).set(auth).send({ overrideMiles: 12.3 });

    const res = await request(app).get('/api/mileage?from=2026-01-01&to=2026-12-31').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.rows).toHaveLength(1);
    expect(res.body.rows[0].overrideMiles).toBe(12.3);
    expect(res.body.rows[0].effectiveMiles).toBe(12.3);
    expect(res.body.totals.miles).toBe(12.3);
  });
});

describe('GET /api/mileage/export.csv', () => {
  it('produces a BOM-prefixed CSV with a TOTAL row and escaped formula-like values', async () => {
    const { agent, auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    await User.updateOne({ email: agent.email }, { subscriptionTier: 'top_producer' });
    const draft = await createDraftTour(app, auth, startPlaceId, propertyIds, {});
    // Rename the tour to a formula-like string to exercise CSV-injection escaping.
    await request(app).patch(`/api/tours/${draft.body.id}`).set(auth).send({ title: '=cmd|/c calc' });
    await completeTourOn(app, auth, draft.body.id, '2026-06-15');

    const res = await request(app).get('/api/mileage/export.csv?from=2026-01-01&to=2026-12-31').set(auth);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('tourpulse-mileage-2026-01-01_2026-12-31.csv');

    const body = res.text;
    expect(body.charCodeAt(0)).toBe(0xfeff);
    expect(body).toContain("'=cmd|/c calc");
    expect(body).toContain('TOTAL');
    expect(body).toContain('Date,Tour,Client,Start address,Stops,Return to start');
  });

  it('POST exports only the selected tours', async () => {
    const { agent, auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    await User.updateOne({ email: agent.email }, { subscriptionTier: 'top_producer' });
    const draft = await createDraftTour(app, auth, startPlaceId, propertyIds, {});
    await completeTourOn(app, auth, draft.body.id, '2026-06-15');
    const post = (tourIds: string[]) =>
      request(app).post('/api/mileage/export.csv').set(auth).send({ from: '2026-01-01', to: '2026-12-31', tourIds });

    expect((await post([draft.body.id])).text).toContain('Real estate property showings');
    expect((await post(['0'.repeat(24)])).text).not.toContain('Real estate property showings');
  });

  it('rejects the Solo plan with 403 PLAN_REQUIRED', async () => {
    const { auth } = await seedLinearTourFixture(app);
    const res = await request(app).get('/api/mileage/export.csv?from=2026-01-01&to=2026-12-31').set(auth);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PLAN_REQUIRED');
  });
});
