import { Schema, model, type Types } from 'mongoose';
import { DateTime } from 'luxon';
import { AppError } from './errors.js';

export type UsageKey = 'optimize' | 'google_matrix_elements' | 'google_routes' | 'google_place_details' | 'google_autocomplete';

const usageCounterSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    key: { type: String, required: true },
    day: { type: String, required: true },
    count: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);
usageCounterSchema.index({ agentId: 1, key: 1, day: 1 }, { unique: true });
usageCounterSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export const UsageCounter = model('UsageCounter', usageCounterSchema, 'usage_counters');

function todayUtc(): string {
  return DateTime.utc().toISODate() as string;
}

export async function incrementUsage(agentId: Types.ObjectId | string, key: UsageKey, by = 1): Promise<number> {
  const doc = await UsageCounter.findOneAndUpdate(
    { agentId, key, day: todayUtc() },
    { $inc: { count: by } },
    { upsert: true, new: true },
  );
  return doc.count;
}

export async function assertDailyLimit(agentId: Types.ObjectId | string, key: 'optimize', limit: number): Promise<void> {
  const doc = await UsageCounter.findOne({ agentId, key, day: todayUtc() });
  if ((doc?.count ?? 0) >= limit) {
    throw new AppError('DAILY_LIMIT_REACHED', `Daily limit for ${key} reached`, { limit });
  }
}
