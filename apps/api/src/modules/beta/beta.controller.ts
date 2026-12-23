import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { registerBeta } from './beta.service.js';

const registerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
  brokerageName: z.string().max(200).optional().nullable(),
  planInterest: z.enum(['basic', 'professional', 'premium', 'unsure']),
  source: z.enum(['main', 'elite_kit']),
  eliteKitNotes: z.string().max(500).optional().nullable(),
});

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const registration = await registerBeta(input);
    res.status(201).json({
      id: registration._id,
      email: registration.email,
      source: registration.source,
      registeredAt: registration.registeredAt,
    });
  } catch (err) {
    next(err);
  }
}
