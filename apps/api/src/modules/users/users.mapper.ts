import { toLocationDTO } from '../../lib/location.mapper.js';
import type { UserDoc } from './user.model.js';

export function toUserDTO(user: UserDoc) {
  return {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    phone: user.phone ?? null,
    brokerageName: user.brokerageName ?? null,
    timezone: user.timezone,
    subscriptionTier: user.subscriptionTier,
    preferences: {
      workingHours: user.preferences.workingHours,
      bufferMinutes: user.preferences.bufferMinutes,
      defaultShowingMinutes: user.preferences.defaultShowingMinutes,
      startLocation: user.preferences.startLocation ? toLocationDTO(user.preferences.startLocation) : null,
      returnToStartDefault: user.preferences.returnToStartDefault,
      navApp: user.preferences.navApp,
      mileageRateCents: user.preferences.mileageRateCents ?? null,
    },
    onboarding: {
      completedAt: user.onboarding.completedAt?.toISOString() ?? null,
      demoViewedAt: user.onboarding.demoViewedAt?.toISOString() ?? null,
    },
  };
}

export type UserDTO = ReturnType<typeof toUserDTO>;
