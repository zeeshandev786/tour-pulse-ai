import type { MePatchInput, OnboardingInput } from '@tourpulse/shared';
import { api } from './client.js';
import type { UserDTO } from './types.js';

export const getMe = (): Promise<UserDTO> => api.get('/me');
export const updateMe = (input: MePatchInput): Promise<UserDTO> => api.patch('/me', input);
export const completeOnboarding = (input: OnboardingInput): Promise<UserDTO> =>
  api.post('/me/onboarding', input);
export const markDemoViewed = (): Promise<void> => api.post('/me/demo-viewed');
