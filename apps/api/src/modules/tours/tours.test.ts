import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createDraftTour, seedLinearTourFixture } from '../../../test/factories/tour.factory.js';
import { registerAgent } from '../../../test/factories/user.factory.js';
import { fakeGeoProvider } from '../../../test/setup.js';

const app = createApp();

describe('POST /api/tours', () => {
  it('creates a draft tour that needs recomputing', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const res = await createDraftTour(app, auth, startPlaceId, propertyIds);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('draft');
    expect(res.body.orderMode).toBe('entry');
    expect(res.body.needsRecompute).toBe(true);
    expect(res.body.stops).toHaveLength(3);
  });
});

describe('POST /api/tours/:id/optimize', () => {
  it('finds the shortest visiting order and reuses the matrix on repeat calls', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);

    const first = await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
    expect(first.status).toBe(200);
    expect(first.body.tour.orderMode).toBe('optimized');
    expect(first.body.tour.needsRecompute).toBe(false);
    // B (nearest), C (middle), A (farthest) are collinear with the start, so the shortest
    // non-returning path visits them in that order — see tour.factory.ts.
    const addresses = first.body.tour.stops.map((s: { property: { formattedAddress: string } }) => s.property.formattedAddress);
    expect(addresses).toEqual([
      '1 Nearest St, Austin, TX, USA',
      '2 Middle St, Austin, TX, USA',
      '3 Farthest St, Austin, TX, USA',
    ]);
    expect(first.body.result.googleCalls.matrixElements).toBeGreaterThan(0);

    const matrixSpy = vi.spyOn(fakeGeoProvider, 'computeRouteMatrix');
    const second = await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
    expect(second.status).toBe(200);
    expect(matrixSpy).not.toHaveBeenCalled();
    expect(second.body.result.googleCalls.matrixElements).toBe(0);
    matrixSpy.mockRestore();
  });

  it('enforces the daily optimization limit', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);

    // OPTIMIZE_DAILY_LIMIT is set to 3 in test/setup.ts.
    for (let i = 0; i < 3; i++) {
      const res = await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
      expect(res.status).toBe(200);
    }
    const limited = await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('DAILY_LIMIT_REACHED');
  });
});

describe('PUT /api/tours/:id/order', () => {
  it('rejects an incomplete permutation', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);
    const stopIds = created.body.stops.map((s: { id: string }) => s.id);

    const res = await request(app)
      .put(`/api/tours/${created.body.id}/order`)
      .set(auth)
      .send({ stopIds: stopIds.slice(0, 2) });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/tours/:id/schedule', () => {
  it('refuses to schedule a tour that still needs recomputing', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);

    const res = await request(app).post(`/api/tours/${created.body.id}/schedule`).set(auth).send({});
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('TOUR_NOT_READY');
  });

  it('schedules a tour once optimized', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);

    const res = await request(app).post(`/api/tours/${created.body.id}/schedule`).set(auth).send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('scheduled');
  });
});

describe('too many stops', () => {
  it('rejects 11 stops with 422 TOO_MANY_STOPS', async () => {
    const { auth, startPlaceId } = await seedLinearTourFixture(app);
    const propertyIds: string[] = [];
    for (let i = 0; i < 11; i++) {
      const placeId = `place-extra-${i}`;
      fakeGeoProvider.addPlace({
        placeId,
        formattedAddress: `${i} Extra St, Austin, TX, USA`,
        street: `${i} Extra St`,
        city: 'Austin',
        state: 'TX',
        zip: '78701',
        point: { type: 'Point', coordinates: [-97.7 + i * 0.001, 30.0] },
      });
      const res = await request(app).post('/api/properties').set(auth).send({ location: { placeId } });
      propertyIds.push(res.body.id);
    }

    const res = await request(app)
      .post('/api/tours')
      .set(auth)
      .send({
        localDate: '2026-10-03',
        startTime: '13:00',
        startLocation: { placeId: startPlaceId },
        stops: propertyIds.map((propertyId) => ({ propertyId })),
      });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('TOO_MANY_STOPS');
  });
});

describe('stop status drives tour status', () => {
  it('moves scheduled -> in_progress on the first done, then -> completed once all are settled', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
    await request(app).post(`/api/tours/${created.body.id}/schedule`).set(auth).send({});

    const tour = await request(app).get(`/api/tours/${created.body.id}`).set(auth);
    const stopIds = tour.body.stops.map((s: { id: string }) => s.id);

    const afterFirst = await request(app)
      .patch(`/api/tours/${created.body.id}/stops/${stopIds[0]}`)
      .set(auth)
      .send({ status: 'done' });
    expect(afterFirst.body.status).toBe('in_progress');

    await request(app).patch(`/api/tours/${created.body.id}/stops/${stopIds[1]}`).set(auth).send({ status: 'skipped' });
    const afterLast = await request(app)
      .patch(`/api/tours/${created.body.id}/stops/${stopIds[2]}`)
      .set(auth)
      .send({ status: 'done' });
    expect(afterLast.body.status).toBe('completed');
  });

  it('rejects edits to a completed tour except agentNotes', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);
    await request(app).post(`/api/tours/${created.body.id}/optimize`).set(auth);
    await request(app).post(`/api/tours/${created.body.id}/schedule`).set(auth).send({});
    const tour = await request(app).get(`/api/tours/${created.body.id}`).set(auth);
    for (const stop of tour.body.stops) {
      await request(app).patch(`/api/tours/${created.body.id}/stops/${stop.id}`).set(auth).send({ status: 'done' });
    }

    const blocked = await request(app).patch(`/api/tours/${created.body.id}`).set(auth).send({ title: 'New title' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('TOUR_NOT_EDITABLE');
  });
});

describe('agent isolation', () => {
  it('returns 404 for another agent’s tour', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);
    const created = await createDraftTour(app, auth, startPlaceId, propertyIds);
    const other = await registerAgent(app);

    const res = await request(app)
      .get(`/api/tours/${created.body.id}`)
      .set('Authorization', `Bearer ${other.accessToken}`);
    expect(res.status).toBe(404);
  });
});
