import mongoose, { type Document, type Model } from 'mongoose';

export interface BetaRegistrationDoc extends Document {
  firstName: string;
  lastName: string;
  email: string;
  brokerageName: string | null;
  planInterest: 'basic' | 'professional' | 'premium' | 'unsure';
  source: 'main' | 'elite_kit';
  eliteKitNotes: string | null;
  registeredAt: Date;
}

const betaRegistrationSchema = new mongoose.Schema<BetaRegistrationDoc>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 100 },
    lastName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    brokerageName: { type: String, default: null, trim: true, maxlength: 200 },
    planInterest: {
      type: String,
      enum: ['basic', 'professional', 'premium', 'unsure'],
      required: true,
    },
    source: { type: String, enum: ['main', 'elite_kit'], required: true },
    eliteKitNotes: { type: String, default: null, trim: true, maxlength: 500 },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

betaRegistrationSchema.index({ email: 1, source: 1 }, { unique: true });

export const BetaRegistration: Model<BetaRegistrationDoc> = mongoose.model(
  'BetaRegistration',
  betaRegistrationSchema,
);
