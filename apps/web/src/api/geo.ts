import { api } from './client.js';
import type { AutocompleteSuggestion, PublicConfigDTO } from './types.js';

export const autocomplete = (
  input: string,
  sessionToken: string,
): Promise<{ suggestions: AutocompleteSuggestion[] }> =>
  api.post('/geo/autocomplete', { input, sessionToken });

export const getConfig = (): Promise<PublicConfigDTO> => api.get('/config');
