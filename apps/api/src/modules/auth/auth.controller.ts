import type { Request, Response } from 'express';
import type { ChangePasswordInput, ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import type { TypedRequest } from '../../lib/http.js';
import { toUserDTO } from '../users/users.mapper.js';
import * as authService from './auth.service.js';
import { REFRESH_COOKIE_NAME, clearRefreshCookie, setRefreshCookie } from './auth.cookies.js';

function authContext(req: Request) {
  return { ip: req.ip ?? '', userAgent: req.headers['user-agent'] ?? '' };
}

function requireRefreshCookie(req: Request): string {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) throw new AppError('INVALID_REFRESH', 'Refresh token is invalid');
  return token;
}

export async function register(req: TypedRequest<RegisterInput>, res: Response) {
  const { user, accessToken, refreshToken } = await authService.register(req.body, authContext(req));
  setRefreshCookie(res, refreshToken);
  res.status(201).json({ accessToken, user: toUserDTO(user) });
}

export async function login(req: TypedRequest<LoginInput>, res: Response) {
  const { user, accessToken, refreshToken } = await authService.login(req.body, authContext(req));
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ accessToken, user: toUserDTO(user) });
}

export async function refresh(req: Request, res: Response) {
  const { user, accessToken, refreshToken } = await authService.refresh(requireRefreshCookie(req), authContext(req));
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ accessToken, user: toUserDTO(user) });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.cookies?.[REFRESH_COOKIE_NAME]);
  clearRefreshCookie(res);
  res.status(204).end();
}

export async function forgotPassword(req: TypedRequest<ForgotPasswordInput>, res: Response) {
  await authService.requestPasswordReset(req.body.email);
  res.status(204).end();
}

export async function resetPassword(req: TypedRequest<ResetPasswordInput>, res: Response) {
  await authService.resetPassword(req.body.token, req.body.password);
  res.status(204).end();
}

export async function changePassword(req: TypedRequest<ChangePasswordInput>, res: Response) {
  const { accessToken, refreshToken } = await authService.changePassword(
    req.user!.id,
    req.body.currentPassword,
    req.body.newPassword,
    authContext(req),
  );
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ accessToken });
}
