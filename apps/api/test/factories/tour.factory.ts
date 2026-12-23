import request from 'supertest';
import type { Express } from 'express';
import { fakeGeoProvider } from '../setup.js';
import { registerAgent } from './user.factory.js';
import { Tour } from '../../src/modules/tours/tour.model.js';

const BASE_LAT = 30.0;
const BASE_LNG = -97.7;

/** Seeds a start point plus stops A/B/C collinear (same latitude) at increasing distance A > C > B,
 * so the shortest non-returning path from start is unambiguously B, C, A. */
export async function seedLinearTourFixture(app: Express) {
  const places = {
    start: { placeId: 'place-start', lng: BASE_LNG, label: 'Start' },
    A: { placeId: 'place-a', lng: BASE_LNG + 0.03, label: '3 Farthest St' },
    B: { placeId: 'place-b', lng: BASE_LNG + 0.01, label: '1 Nearest St' },
    C: { placeId: 'place-c', lng: BASE_LNG + 0.02, label: '2 Middle St' },
  };
  for (const p of Object.values(places)) {
    fakeGeoProvider.addPlace({
      placeId: p.placeId,
      formattedAddress: `${p.label}, Austin, TX, USA`,
      street: p.label,
      city: 'Austin',
      state: 'TX',
      zip: '78701',
      point: { type: 'Point', coordinates: [p.lng, BASE_LAT] },
    });
  }

  const agent = await registerAgent(app);
  const auth = { Authorization: `Bearer ${agent.accessToken}` };

  const propertyIds: Record<'A' | 'B' | 'C', string> = { A: '', B: '', C: '' };
  for (const key of ['A', 'B', 'C'] as const) {
    const res = await request(app).post('/api/properties').set(auth).send({ location: { placeId: places[key].placeId } });
    propertyIds[key] = res.body.id;
  }

  return { agent, auth, propertyIds, startPlaceId: places.start.placeId };
}

export async function createDraftTour(
  app: Express,
  auth: Record<string, string>,
  startPlaceId: string,
  propertyIds: Record<'A' | 'B' | 'C', string>,
  overrides: Partial<{ localDate: string; startTime: string }> = {},
) {
  const res = await request(app)
    .post('/api/tours')
    .set(auth)
    .send({
      localDate: overrides.localDate ?? '2026-10-03',
      startTime: overrides.startTime ?? '13:00',
      startLocation: { placeId: startPlaceId },
      returnToStart: false,
      bufferMinutes: 0,
      stops: [
        { propertyId: propertyIds.A },
        { propertyId: propertyIds.B },
        { propertyId: propertyIds.C },
      ],
    });
  return res;
}

/** Optimizes a draft tour via the API (so metrics reflect real computed drive/distance), then
 * backdates it directly through the model into a completed tour on the given local date. */
export async function completeTourOn(app: Express, auth: Record<string, string>, tourId: string, localDate: string) {
  await request(app).post(`/api/tours/${tourId}/optimize`).set(auth);
  await Tour.updateOne({ _id: tourId }, { status: 'completed', completedAt: new Date(), localDate });
}
