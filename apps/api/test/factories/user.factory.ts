import request from 'supertest';
import type { Express } from 'express';

export const VALID_PASSWORD = 'correct horse battery staple';

export async function registerAgent(
  app: Express,
  overrides: Partial<{ email: string; password: string; fullName: string; timezone: string }> = {},
) {
  const email = overrides.email ?? `agent-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      email,
      password: overrides.password ?? VALID_PASSWORD,
      fullName: overrides.fullName ?? 'Jamie Agent',
      timezone: overrides.timezone ?? 'America/Chicago',
    });
  const refreshCookie = res.headers['set-cookie']?.[0] as string | undefined;
  return { res, email, accessToken: res.body.accessToken as string, refreshCookie };
}
