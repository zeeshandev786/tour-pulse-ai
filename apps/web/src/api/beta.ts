export interface BetaRegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  brokerageName?: string;
  planInterest: 'basic' | 'professional' | 'premium' | 'unsure';
  source: 'main' | 'elite_kit';
  eliteKitNotes?: string;
}

export async function registerBeta(input: BetaRegisterInput): Promise<void> {
  const res = await fetch('/api/beta/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = body?.error?.message ?? 'Registration failed. Please try again.';
    throw new Error(message);
  }
}
