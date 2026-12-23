import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { verifyAccessToken } from './tokens.js';
import { AppError } from './errors.js';
import { User } from '../modules/users/user.model.js';

const TOKEN_VERSION_CACHE_TTL_MS = 60_000;
const tokenVersionCache = new Map<string, { version: number; expiresAt: number }>();

async function getTokenVersion(userId: string): Promise<number | null> {
  const cached = tokenVersionCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.version;

  const user = await User.findById(userId).select('tokenVersion').lean();
  if (!user) return null;
  tokenVersionCache.set(userId, { version: user.tokenVersion, expiresAt: Date.now() + TOKEN_VERSION_CACHE_TTL_MS });
  return user.tokenVersion;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new AppError('UNAUTHORIZED', 'Missing access token'));
    return;
  }

  try {
    const payload = verifyAccessToken(header.slice('Bearer '.length));
    const currentVersion = await getTokenVersion(payload.sub);
    if (currentVersion === null || currentVersion !== payload.v) {
      next(new AppError('UNAUTHORIZED', 'Session is no longer valid'));
      return;
    }
    req.user = { id: payload.sub, tz: payload.tz };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('TOKEN_EXPIRED', 'Access token expired'));
      return;
    }
    next(new AppError('UNAUTHORIZED', 'Invalid access token'));
  }
}
