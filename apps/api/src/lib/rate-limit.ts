import rateLimit, { type Options } from 'express-rate-limit';
import { env } from '../config/env.js';

const MINUTES = 60_000;
// express-rate-limit still counts hits in test env; integration tests register/login far more often
// than a real client would within 15 minutes, so scale limits up rather than disable them outright.
const TEST_SCALE = env.NODE_ENV === 'test' ? 100 : 1;

const rateLimitedHandler: Options['handler'] = (_req, res) => {
  res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests' } });
};

export const globalLimiter = rateLimit({
  windowMs: 5 * MINUTES,
  limit: 300 * TEST_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitedHandler,
});

/** A fresh 10-per-15-min-per-IP bucket — one instance per route, so routes don't starve each other. */
export function createAuthLimiter() {
  return rateLimit({
    windowMs: 15 * MINUTES,
    limit: 10 * TEST_SCALE,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitedHandler,
  });
}

export const refreshLimiter = rateLimit({
  windowMs: 15 * MINUTES,
  limit: 60 * TEST_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitedHandler,
});

export const autocompleteLimiter = rateLimit({
  windowMs: MINUTES,
  limit: 60 * TEST_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'unknown',
  handler: rateLimitedHandler,
});
