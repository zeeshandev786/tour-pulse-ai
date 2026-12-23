import { AppError } from '../../lib/errors.js';
import { BetaRegistration, type BetaRegistrationDoc } from './beta.model.js';

export interface BetaRegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  brokerageName?: string | null;
  planInterest: 'basic' | 'professional' | 'premium' | 'unsure';
  source: 'main' | 'elite_kit';
  eliteKitNotes?: string | null;
}

export async function registerBeta(input: BetaRegisterInput): Promise<BetaRegistrationDoc> {
  const existing = await BetaRegistration.findOne({ email: input.email, source: input.source });
  if (existing) {
    throw new AppError('BETA_DUPLICATE', 'This email is already registered for the beta program.');
  }

  return BetaRegistration.create({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    brokerageName: input.brokerageName ?? null,
    planInterest: input.planInterest,
    source: input.source,
    eliteKitNotes: input.eliteKitNotes ?? null,
  });
}
