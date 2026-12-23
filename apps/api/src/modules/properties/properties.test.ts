import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { registerAgent } from '../../../test/factories/user.factory.js';
import { fakeGeoProvider } from '../../../test/setup.js';
import { Property } from './property.model.js';

const app = createApp();

function seedPlace(placeId: string, address = '1204 Maple Ave, Austin, TX 78702, USA') {
  fakeGeoProvider.addPlace({
    placeId,
    formattedAddress: address,
    street: '1204 Maple Ave',
    city: 'Austin',
    state: 'TX',
    zip: '78702',
    point: { type: 'Point', coordinates: [-97.756, 30.3072] },
  });
}

describe('POST /api/properties', () => {
  it('creates a property with encrypted codes at rest', async () => {
    seedPlace('place-a');
    const { accessToken } = await registerAgent(app);

    const res = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        location: { placeId: 'place-a' },
        label: 'Blue house',
        lockboxCode: '1234',
        gateCode: '9999',
      });

    expect(res.status).toBe(201);
    expect(res.body.lockboxCode).toBe('1234');
    expect(res.body.gateCode).toBe('9999');

    const raw = await Property.findById(res.body.id).lean();
    expect(raw!.lockboxCode!.ct).not.toContain('1234');
    expect(JSON.stringify(raw)).not.toContain('1234');
  });

  it('returns 409 PROPERTY_DUPLICATE for the same placeId', async () => {
    seedPlace('place-b');
    const { accessToken } = await registerAgent(app);
    const first = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ location: { placeId: 'place-b' } });

    const second = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ location: { placeId: 'place-b' } });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('PROPERTY_DUPLICATE');
    expect(second.body.error.details.existingId).toBe(first.body.id);
  });
});

describe('GET /api/properties', () => {
  it('omits codes from the list view', async () => {
    seedPlace('place-c');
    const { accessToken } = await registerAgent(app);
    await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ location: { placeId: 'place-c' }, lockboxCode: '4321' });

    const res = await request(app)
      .get('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.items[0].hasLockbox).toBe(true);
    expect(res.body.items[0]).not.toHaveProperty('lockboxCode');
  });
});

describe('GET /api/properties sort / filter / paginate', () => {
  it('filters by flags and city, sorts, and paginates', async () => {
    const { accessToken } = await registerAgent(app);
    const auth = { Authorization: `Bearer ${accessToken}` };
    for (const [id, city, extra] of [
      ['s1', 'Dallas', { lockboxCode: '1111' }],
      ['s2', 'Austin', {}],
      ['s3', 'Austin', { lockboxCode: '2222' }],
    ] as const) {
      fakeGeoProvider.addPlace({
        placeId: id,
        formattedAddress: `${id} Main St, ${city}, TX, USA`,
        street: `${id} Main St`,
        city,
        state: 'TX',
        zip: '78702',
        point: { type: 'Point', coordinates: [-97.7, 30.3] },
      });
      await request(app)
        .post('/api/properties')
        .set(auth)
        .send({ location: { placeId: id }, ...extra });
    }
    const get = (qs: string) => request(app).get(`/api/properties?${qs}`).set(auth);

    expect((await get('hasLockbox=true')).body.total).toBe(2);
    expect((await get('city=Austin')).body.total).toBe(2);
    const grouped = await get('groupBy=city');
    expect(grouped.body.items.map((p: { location: { city: string } }) => p.location.city)).toEqual([
      'Austin',
      'Austin',
      'Dallas',
    ]);
    const page2 = await get('sort=address&limit=2&page=2');
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.total).toBe(3);
    expect((await request(app).get('/api/properties/cities').set(auth)).body).toEqual([
      'Austin',
      'Dallas',
    ]);
  });
});

describe('agent isolation', () => {
  it('returns 404 for another agent’s property', async () => {
    seedPlace('place-d');
    const agentA = await registerAgent(app);
    const agentB = await registerAgent(app);
    const created = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${agentA.accessToken}`)
      .send({ location: { placeId: 'place-d' } });

    const res = await request(app)
      .get(`/api/properties/${created.body.id}`)
      .set('Authorization', `Bearer ${agentB.accessToken}`);
    expect(res.status).toBe(404);
  });
});

describe('archive / restore', () => {
  it('archives and restores a property', async () => {
    seedPlace('place-e');
    const { accessToken } = await registerAgent(app);
    const created = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ location: { placeId: 'place-e' } });

    const archived = await request(app)
      .delete(`/api/properties/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(archived.status).toBe(204);

    const listWithoutArchived = await request(app)
      .get('/api/properties')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listWithoutArchived.body.items).toHaveLength(0);

    const restored = await request(app)
      .post(`/api/properties/${created.body.id}/restore`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(restored.status).toBe(200);
    expect(restored.body.archived).toBe(false);
  });
});
