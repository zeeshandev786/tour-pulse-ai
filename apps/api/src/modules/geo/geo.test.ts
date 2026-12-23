import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { registerAgent } from '../../../test/factories/user.factory.js';
import { fakeGeoProvider } from '../../../test/setup.js';

const app = createApp();

describe('POST /api/geo/autocomplete', () => {
  it('returns suggestions for an authenticated agent', async () => {
    fakeGeoProvider.addPlace({
      placeId: 'place-1',
      formattedAddress: '1204 Maple Ave, Austin, TX 78702, USA',
      street: '1204 Maple Ave',
      city: 'Austin',
      state: 'TX',
      zip: '78702',
      point: { type: 'Point', coordinates: [-97.756, 30.3072] },
    });
    const { accessToken } = await registerAgent(app);

    const res = await request(app)
      .post('/api/geo/autocomplete')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ input: '1204 Maple', sessionToken: '3fa85f64-5717-4562-b3fc-2c963f66afa6' });

    expect(res.status).toBe(200);
    expect(res.body.suggestions).toEqual(
      expect.arrayContaining([expect.objectContaining({ placeId: 'place-1' })]),
    );
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app)
      .post('/api/geo/autocomplete')
      .send({ input: 'abc', sessionToken: '3fa85f64-5717-4562-b3fc-2c963f66afa6' });
    expect(res.status).toBe(401);
  });
});
