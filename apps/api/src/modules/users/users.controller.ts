import type { Request, Response } from 'express';
import type { MePatchInput, OnboardingInput } from '@tourpulse/shared';
import type { TypedRequest } from '../../lib/http.js';
import * as usersService from './users.service.js';
import { toUserDTO } from './users.mapper.js';

export async function getMe(req: Request, res: Response) {
  const user = await usersService.getMe(req.user!.id);
  res.json(toUserDTO(user));
}

export async function updateMe(req: TypedRequest<MePatchInput>, res: Response) {
  const user = await usersService.updateMe(req.user!.id, req.body);
  res.json(toUserDTO(user));
}

export async function completeOnboarding(req: TypedRequest<OnboardingInput>, res: Response) {
  const user = await usersService.completeOnboarding(req.user!.id, req.body);
  res.json(toUserDTO(user));
}

export async function markDemoViewed(req: Request, res: Response) {
  await usersService.markDemoViewed(req.user!.id);
  res.status(204).end();
}
