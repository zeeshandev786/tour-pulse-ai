import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createDraftTour, seedLinearTourFixture } from '../../test/factories/tour.factory.js';
import { completePastTours } from '../modules/tours/tours.service.js';
import { Tour } from '../modules/tours/tour.model.js';

const app = createApp();

describe('completePastTours', () => {
  it('completes overdue scheduled and in_progress tours and is idempotent', async () => {
    const { auth, startPlaceId, propertyIds } = await seedLinearTourFixture(app);

    const scheduled = await createDraftTour(app, auth, startPlaceId, propertyIds, { localDate: '2026-01-01' });
    await request(app).post(`/api/tours/${scheduled.body.id}/optimize`).set(auth);
    await request(app).post(`/api/tours/${scheduled.body.id}/schedule`).set(auth).send({});
    await Tour.updateOne({ _id: scheduled.body.id }, { endAt: new Date(Date.now() - 3 * 60 * 60 * 1000) }); // 3h ago

    const inProgress = await createDraftTour(app, auth, startPlaceId, propertyIds, { localDate: '2026-01-02' });
    await request(app).post(`/api/tours/${inProgress.body.id}/optimize`).set(auth);
    await request(app).post(`/api/tours/${inProgress.body.id}/schedule`).set(auth).send({});
    await request(app).post(`/api/tours/${inProgress.body.id}/start`).set(auth);
    await Tour.updateOne({ _id: inProgress.body.id }, { endAt: new Date(Date.now() - 7 * 60 * 60 * 1000) }); // 7h ago

    const notYetOverdue = await createDraftTour(app, auth, startPlaceId, propertyIds, { localDate: '2026-01-03' });
    await request(app).post(`/api/tours/${notYetOverdue.body.id}/optimize`).set(auth);
    await request(app).post(`/api/tours/${notYetOverdue.body.id}/schedule`).set(auth).send({});
    await Tour.updateOne({ _id: notYetOverdue.body.id }, { endAt: new Date(Date.now() - 30 * 60 * 1000) }); // 30m ago

    const now = new Date();
    const firstRun = await completePastTours(now);
    expect(firstRun).toBe(2);

    const [a, b, c] = await Promise.all([
      Tour.findById(scheduled.body.id),
      Tour.findById(inProgress.body.id),
      Tour.findById(notYetOverdue.body.id),
    ]);
    expect(a!.status).toBe('completed');
    expect(b!.status).toBe('completed');
    expect(c!.status).toBe('scheduled');

    const secondRun = await completePastTours(now);
    expect(secondRun).toBe(0);
  });
});
