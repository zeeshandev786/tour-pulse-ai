import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { registerAgent } from '../../../test/factories/user.factory.js';

const app = createApp();

describe('POST /api/clients', () => {
  it('creates a client and normalizes phone to E.164', async () => {
    const { accessToken } = await registerAgent(app);
    const res = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fullName: 'John Smith', phone: '(512) 555-0100' });
    expect(res.status).toBe(201);
    expect(res.body.phone).toBe('+15125550100');
  });
});

describe('agent isolation', () => {
  it('returns 404 when updating another agent’s client', async () => {
    const agentA = await registerAgent(app);
    const agentB = await registerAgent(app);
    const created = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${agentA.accessToken}`)
      .send({ fullName: 'John Smith' });

    const res = await request(app)
      .patch(`/api/clients/${created.body.id}`)
      .set('Authorization', `Bearer ${agentB.accessToken}`)
      .send({ fullName: 'Hacked Name' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/clients/:id', () => {
  it('archives the client', async () => {
    const { accessToken } = await registerAgent(app);
    const created = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fullName: 'Jane Doe' });

    const res = await request(app).delete(`/api/clients/${created.body.id}`).set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(204);

    const list = await request(app).get('/api/clients').set('Authorization', `Bearer ${accessToken}`);
    expect(list.body.items).toHaveLength(0);
  });
});
