import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { locationSchema } from '../../lib/location.schema.js';

const preferencesSchema = new Schema(
  {
    workingHours: {
      days: { type: [Number], required: true, default: [1, 2, 3, 4, 5, 6] },
      start: { type: String, required: true, default: '09:00' },
      end: { type: String, required: true, default: '18:00' },
    },
    bufferMinutes: { type: Number, required: true, default: 15 },
    defaultShowingMinutes: { type: Number, required: true, default: 30 },
    startLocation: { type: locationSchema, default: null },
    returnToStartDefault: { type: Boolean, required: true, default: true },
    navApp: { type: String, enum: ['google', 'apple', 'waze'], required: true, default: 'google' },
    mileageRateCents: { type: Number, default: null },
  },
  { _id: false },
);

const onboardingSchema = new Schema(
  {
    completedAt: { type: Date, default: null },
    demoViewedAt: { type: Date, default: null },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, required: true, default: 0 },
    fullName: { type: String, required: true, minlength: 1, maxlength: 100 },
    phone: { type: String, default: null },
    brokerageName: { type: String, default: null, maxlength: 120 },
    timezone: { type: String, required: true },
    preferences: { type: preferencesSchema, required: true, default: () => ({}) },
    onboarding: { type: onboardingSchema, required: true, default: () => ({}) },
    // ponytail: placeholder until billing (Order 4) — no checkout yet, tier is set manually in the DB.
    subscriptionTier: { type: String, enum: ['solo', 'top_producer', 'team'], required: true, default: 'solo' },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserAttrs>;

export const User = model('User', userSchema, 'users');
