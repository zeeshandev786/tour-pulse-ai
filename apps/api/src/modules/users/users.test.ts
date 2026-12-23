import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { registerAgent } from '../../../test/factories/user.factory.js';
import { fakeGeoProvider } from '../../../test/setup.js';

const app = createApp();

function seedOfficePlace() {
  fakeGeoProvider.addPlace({
    placeId: 'place-office-1',
    formattedAddress: '100 Congress Ave, Austin, TX 78701, USA',
    street: '100 Congress Ave',
    city: 'Austin',
    state: 'TX',
    zip: '78701',
    point: { type: 'Point', coordinates: [-97.7431, 30.2672] },
  });
}

const basePreferences = {
  workingHours: { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' },
  bufferMinutes: 15,
  defaultShowingMinutes: 30,
  startLocation: null,
  returnToStartDefault: true,
  navApp: 'google' as const,
  mileageRateCents: null,
};

describe('GET /api/me', () => {
  it('returns the current agent', async () => {
    const { accessToken, email } = await registerAgent(app);
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(email);
    expect(res.body.onboarding.completedAt).toBeNull();
  });

  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/me/onboarding', () => {
  it('completes onboarding and resolves the start location', async () => {
    seedOfficePlace();
    const { accessToken } = await registerAgent(app);

    const res = await request(app)
      .post('/api/me/onboarding')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        fullName: 'Jamie Agent',
        timezone: 'America/Chicago',
        preferences: { ...basePreferences, startLocation: { placeId: 'place-office-1' } },
      });

    expect(res.status).toBe(200);
    expect(res.body.onboarding.completedAt).toEqual(expect.any(String));
    expect(res.body.preferences.startLocation).toMatchObject({
      placeId: 'place-office-1',
      lat: 30.2672,
      lng: -97.7431,
    });
  });

  it('returns PLACE_NOT_FOUND for an unknown placeId', async () => {
    const { accessToken } = await registerAgent(app);
    const res = await request(app)
      .post('/api/me/onboarding')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        fullName: 'Jamie Agent',
        timezone: 'America/Chicago',
        preferences: { ...basePreferences, startLocation: { placeId: 'does-not-exist' } },
      });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PLACE_NOT_FOUND');
  });
});

describe('PATCH /api/me', () => {
  it('updates profile fields', async () => {
    const { accessToken } = await registerAgent(app);
    const res = await request(app)
      .patch('/api/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ brokerageName: 'Acme Realty' });
    expect(res.status).toBe(200);
    expect(res.body.brokerageName).toBe('Acme Realty');
  });
});

describe('POST /api/me/demo-viewed', () => {
  it('marks the demo as viewed', async () => {
    const { accessToken } = await registerAgent(app);
    const res = await request(app).post('/api/me/demo-viewed').set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(204);

    const me = await request(app).get('/api/me').set('Authorization', `Bearer ${accessToken}`);
    expect(me.body.onboarding.demoViewedAt).toEqual(expect.any(String));
  });
});
