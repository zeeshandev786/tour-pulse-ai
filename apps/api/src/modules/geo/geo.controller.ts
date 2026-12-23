import type { Response } from 'express';
import type { AutocompleteInput } from '@tourpulse/shared';
import type { TypedRequest } from '../../lib/http.js';
import { geoService } from './geo.service.js';

export async function autocomplete(req: TypedRequest<AutocompleteInput>, res: Response) {
  const suggestions = await geoService.autocomplete(req.user!.id, req.body.input, req.body.sessionToken);
  res.json({ suggestions });
}
