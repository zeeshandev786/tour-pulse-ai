import { z } from 'zod';

export const autocompleteInputSchema = z
  .object({
    input: z.string().min(3).max(200),
    sessionToken: z.string().uuid(),
  })
  .strict();
export type AutocompleteInput = z.infer<typeof autocompleteInputSchema>;
