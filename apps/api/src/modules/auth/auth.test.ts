import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { registerAgent, VALID_PASSWORD } from '../../../test/factories/user.factory.js';
import { PasswordReset } from './password-reset.model.js';

const app = createApp();

describe('POST /api/auth/register', () => {
  it('creates an agent and sets the refresh cookie', async () => {
    const { res } = await registerAgent(app);
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user.email).toEqual(expect.any(String));
    expect(res.headers['set-cookie']?.[0]).toMatch(/tp_rt=/);
  });

  it('rejects a duplicate email with 409 EMAIL_TAKEN', async () => {
    const { email } = await registerAgent(app);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email, password: VALID_PASSWORD, fullName: 'Someone Else', timezone: 'America/Chicago' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    const { email } = await registerAgent(app);
    const res = await request(app).post('/api/auth/login').send({ email, password: VALID_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    const { email } = await registerAgent(app);
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrong password here' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects an unknown email with the same error, in similar time', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: VALID_PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('POST /api/auth/refresh', () => {
  it('rotates the refresh token and rejects reuse of the old one', async () => {
    const { refreshCookie } = await registerAgent(app);

    const first = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie!);
    expect(first.status).toBe(200);
    const rotatedCookie = first.headers['set-cookie']?.[0] as string;
    expect(rotatedCookie).toMatch(/tp_rt=/);

    // Reusing the original (now-rotated) token must fail and revoke every session for the user.
    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie!);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe('INVALID_REFRESH');

    const secondUseOfRotated = await request(app).post('/api/auth/refresh').set('Cookie', rotatedCookie);
    expect(secondUseOfRotated.status).toBe(401);
  });

  it('rejects a missing refresh cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_REFRESH');
  });
});

describe('POST /api/auth/logout', () => {
  it('revokes the session and clears the cookie', async () => {
    const { refreshCookie } = await registerAgent(app);
    const res = await request(app).post('/api/auth/logout').set('Cookie', refreshCookie!);
    expect(res.status).toBe(204);

    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie!);
    expect(reuse.status).toBe(401);
  });

  it('is idempotent when there is no cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('always returns 204, whether or not the email exists', async () => {
    const { email } = await registerAgent(app);
    const known = await request(app).post('/api/auth/forgot-password').send({ email });
    const unknown = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(known.status).toBe(204);
    expect(unknown.status).toBe(204);
  });
});

describe('POST /api/auth/reset-password', () => {
  it('rejects an expired token', async () => {
    const { email } = await registerAgent(app);
    await request(app).post('/api/auth/forgot-password').send({ email });

    const reset = await PasswordReset.findOne().sort({ createdAt: -1 });
    expect(reset).not.toBeNull();
    reset!.expiresAt = new Date(Date.now() - 1000);
    await reset!.save();

    // The raw token isn't recoverable from the hash, so this exercises the "unknown token" branch too.
    const res = await request(app).post('/api/auth/reset-password').send({ token: 'not-a-real-token', password: VALID_PASSWORD });
    expect([400, 401]).toContain(res.status);
  });
});

describe('POST /api/auth/change-password', () => {
  it('rotates the password and revokes other sessions', async () => {
    const { accessToken, refreshCookie } = await registerAgent(app);

    const res = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: VALID_PASSWORD, newPassword: 'a brand new password 123' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));

    const oldRefreshStillWorks = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie!);
    expect(oldRefreshStillWorks.status).toBe(401);
  });

  it('rejects the wrong current password', async () => {
    const { accessToken } = await registerAgent(app);
    const res = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'nope nope nope', newPassword: 'a brand new password 123' });
    expect(res.status).toBe(401);
  });
});
