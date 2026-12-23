import argon2 from 'argon2';
import type { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { randomToken, sha256, signAccessToken } from '../../lib/tokens.js';
import { User, type UserDoc } from '../users/user.model.js';
import { Session } from './session.model.js';
import { PasswordReset } from './password-reset.model.js';
import { createEmailService } from '../email/email.service.js';
import { templates } from '../email/templates.js';
import { createLogger } from '../../lib/logger.js';

const logger = createLogger('Auth');

const emailService = createEmailService(env);

export type AuthContext = { ip: string; userAgent: string };
export type AuthResult = { user: UserDoc; accessToken: string; refreshToken: string };

let dummyHash: string | null = null;
async function getDummyHash(): Promise<string> {
  dummyHash ??= await argon2.hash(randomToken(16));
  return dummyHash;
}

async function createSession(userId: UserDoc['_id'], ctx: AuthContext): Promise<string> {
  const token = randomToken();
  await Session.create({
    userId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
    userAgent: ctx.userAgent.slice(0, 200),
    ip: ctx.ip,
  });
  return token;
}

function issueAccessToken(user: UserDoc): string {
  return signAccessToken({ id: user._id.toString(), tz: user.timezone, tokenVersion: user.tokenVersion });
}

export async function register(
  input: { email: string; password: string; fullName: string; timezone: string },
  ctx: AuthContext,
): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    logger.warn(`Registration rejected, email already in use: ${input.email}`);
    throw new AppError('EMAIL_TAKEN', 'This email is already registered');
  }

  const passwordHash = await argon2.hash(input.password);
  const user = await User.create({
    email: input.email,
    passwordHash,
    fullName: input.fullName,
    timezone: input.timezone,
  });

  const refreshToken = await createSession(user._id, ctx);
  logger.info(`User registered: ${user.id} (${user.email})`);
  return { user, accessToken: issueAccessToken(user), refreshToken };
}

export async function login(input: { email: string; password: string }, ctx: AuthContext): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email });
  const valid = await argon2.verify(user?.passwordHash ?? (await getDummyHash()), input.password).catch(() => false);
  if (!user || !valid) {
    logger.warn(`Login failed for ${input.email}`);
    throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const refreshToken = await createSession(user._id, ctx);
  logger.info(`User logged in: ${user.id} (${user.email})`);
  return { user, accessToken: issueAccessToken(user), refreshToken };
}

export async function refresh(refreshToken: string, ctx: AuthContext): Promise<AuthResult> {
  const session = await Session.findOne({ tokenHash: sha256(refreshToken) });
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    throw new AppError('INVALID_REFRESH', 'Refresh token is invalid');
  }
  if (session.rotatedAt) {
    // Reuse of an already-rotated token: treat as compromise and revoke every session for this user.
    await Session.updateMany({ userId: session.userId, revokedAt: null }, { revokedAt: new Date() });
    throw new AppError('INVALID_REFRESH', 'Refresh token is invalid');
  }

  const user = await User.findById(session.userId);
  if (!user) throw new AppError('INVALID_REFRESH', 'Refresh token is invalid');

  session.rotatedAt = new Date();
  await session.save();

  const newRefreshToken = await createSession(user._id, ctx);
  return { user, accessToken: issueAccessToken(user), refreshToken: newRefreshToken };
}

export async function logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  const { modifiedCount } = await Session.updateOne({ tokenHash: sha256(refreshToken), revokedAt: null }, { revokedAt: new Date() });
  if (modifiedCount) logger.info('User logged out');
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await User.findOne({ email });
  if (!user) return;

  const token = randomToken();
  await PasswordReset.create({
    userId: user._id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });

  const url = `${env.APP_URL}/reset-password?token=${token}`;
  const content = templates.passwordReset({ name: user.fullName, url });
  await emailService.send({ to: user.email, ...content }).catch(() => {
    // send failures are logged inside the email service; forgot-password still responds 204
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const reset = await PasswordReset.findOne({ tokenHash: sha256(token) });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
    throw new AppError('INVALID_REFRESH', 'Reset token is invalid or expired');
  }

  const user = await User.findById(reset.userId);
  if (!user) throw new AppError('INVALID_REFRESH', 'Reset token is invalid or expired');

  reset.usedAt = new Date();
  await reset.save();

  user.passwordHash = await argon2.hash(newPassword);
  user.tokenVersion += 1;
  await user.save();

  await revokeAllSessions(user._id);
}

export async function changePassword(
  userId: Types.ObjectId | string,
  currentPassword: string,
  newPassword: string,
  ctx: AuthContext,
): Promise<{ accessToken: string; refreshToken: string }> {
  const user = await User.findById(userId);
  if (!user) throw new AppError('UNAUTHORIZED', 'Not authenticated');

  const valid = await argon2.verify(user.passwordHash, currentPassword).catch(() => false);
  if (!valid) throw new AppError('INVALID_CREDENTIALS', 'Current password is incorrect');

  user.passwordHash = await argon2.hash(newPassword);
  user.tokenVersion += 1;
  await user.save();

  await revokeAllSessions(user._id);
  const refreshToken = await createSession(user._id, ctx);
  return { accessToken: issueAccessToken(user), refreshToken };
}

export async function revokeAllSessions(userId: Types.ObjectId | string): Promise<void> {
  await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
}
