import type { Types } from 'mongoose';
import type { MePatchInput, OnboardingInput } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import { geoService } from '../geo/geo.service.js';
import { User, type UserDoc } from './user.model.js';

async function requireUser(userId: Types.ObjectId | string): Promise<UserDoc> {
  const user = await User.findById(userId);
  if (!user) throw new AppError('UNAUTHORIZED', 'Not authenticated');
  return user;
}

export async function getMe(userId: Types.ObjectId | string): Promise<UserDoc> {
  return requireUser(userId);
}

export async function updateMe(userId: Types.ObjectId | string, input: MePatchInput): Promise<UserDoc> {
  const user = await requireUser(userId);

  if (input.fullName !== undefined) user.fullName = input.fullName;
  if (input.phone !== undefined) user.phone = input.phone;
  if (input.brokerageName !== undefined) user.brokerageName = input.brokerageName;
  if (input.timezone !== undefined) user.timezone = input.timezone; // does not affect tours already created (they keep their own timezone)

  if (input.preferences) {
    const prefs = input.preferences;
    if (prefs.workingHours !== undefined) user.preferences.workingHours = prefs.workingHours;
    if (prefs.bufferMinutes !== undefined) user.preferences.bufferMinutes = prefs.bufferMinutes;
    if (prefs.defaultShowingMinutes !== undefined) user.preferences.defaultShowingMinutes = prefs.defaultShowingMinutes;
    if (prefs.returnToStartDefault !== undefined) user.preferences.returnToStartDefault = prefs.returnToStartDefault;
    if (prefs.navApp !== undefined) user.preferences.navApp = prefs.navApp;
    if (prefs.mileageRateCents !== undefined) user.preferences.mileageRateCents = prefs.mileageRateCents;
    if (prefs.startLocation !== undefined) {
      user.preferences.startLocation = prefs.startLocation ? await geoService.resolvePlace(prefs.startLocation) : null;
    }
  }

  await user.save();
  return user;
}

export async function completeOnboarding(userId: Types.ObjectId | string, input: OnboardingInput): Promise<UserDoc> {
  const user = await requireUser(userId);

  user.fullName = input.fullName;
  if (input.phone !== undefined) user.phone = input.phone;
  if (input.brokerageName !== undefined) user.brokerageName = input.brokerageName;
  user.timezone = input.timezone;
  user.preferences.workingHours = input.preferences.workingHours;
  user.preferences.bufferMinutes = input.preferences.bufferMinutes;
  user.preferences.defaultShowingMinutes = input.preferences.defaultShowingMinutes;
  user.preferences.returnToStartDefault = input.preferences.returnToStartDefault;
  user.preferences.navApp = input.preferences.navApp;
  user.preferences.mileageRateCents = input.preferences.mileageRateCents;
  user.preferences.startLocation = input.preferences.startLocation
    ? await geoService.resolvePlace(input.preferences.startLocation)
    : null;
  user.onboarding.completedAt = new Date();

  await user.save();
  return user;
}

export async function markDemoViewed(userId: Types.ObjectId | string): Promise<void> {
  await User.updateOne({ _id: userId }, { 'onboarding.demoViewedAt': new Date() });
}

export async function getAgentTimezone(userId: Types.ObjectId | string): Promise<string> {
  const user = await User.findById(userId).select('timezone').lean();
  if (!user) throw new AppError('UNAUTHORIZED', 'Not authenticated');
  return user.timezone;
}

export async function getAgentMileageRateCents(userId: Types.ObjectId | string): Promise<number | null> {
  const user = await User.findById(userId).select('preferences.mileageRateCents').lean();
  if (!user) throw new AppError('UNAUTHORIZED', 'Not authenticated');
  return user.preferences.mileageRateCents ?? null;
}
