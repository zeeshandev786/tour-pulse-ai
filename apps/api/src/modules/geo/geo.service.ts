import type { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { incrementUsage } from '../../lib/usage.js';
import { User } from '../users/user.model.js';
import type { LocationInput } from '@tourpulse/shared';
import type { AutocompleteSuggestion, GeoProvider, LatLng, PlaceDetails } from './geo.types.js';
import * as placesClient from './google-places.client.js';
import * as routesClient from './google-routes.client.js';

export const googleGeoProvider: GeoProvider = {
  autocomplete: placesClient.autocomplete,
  getPlaceDetails: placesClient.getPlaceDetails,
  computeRouteMatrix: routesClient.computeRouteMatrix,
  computeRoutePolyline: routesClient.computeRoutePolyline,
};

export type MatrixNode = LatLng & { label: string };
export type MatrixOpts = { trafficAware: boolean; departureTime?: Date };

export function createGeoService(provider: GeoProvider) {
  async function autocomplete(
    agentId: Types.ObjectId | string,
    input: string,
    sessionToken: string,
  ): Promise<AutocompleteSuggestion[]> {
    // Reads the User model directly (not users.service) to avoid a circular dependency:
    // users.service depends on geo.service.resolvePlace for startLocation input.
    const user = await User.findById(agentId).select('preferences.startLocation').lean();
    const point = user?.preferences?.startLocation?.point;
    const bias: LatLng | undefined = point ? { lat: point.coordinates[1]!, lng: point.coordinates[0]! } : undefined;
    const suggestions = await provider.autocomplete(input, sessionToken, bias);
    await incrementUsage(agentId, 'google_autocomplete');
    return suggestions;
  }

  async function resolvePlace(input: LocationInput): Promise<PlaceDetails> {
    if (!env.GOOGLE_MAPS_SERVER_KEY) {
      throw new AppError('MAPS_NOT_CONFIGURED', 'Google Maps is not configured. Add GOOGLE_MAPS_SERVER_KEY to enable address lookup.');
    }
    const details = await provider.getPlaceDetails(input.placeId, input.sessionToken);
    if (!details) throw new AppError('PLACE_NOT_FOUND', 'Google could not find this place');
    return details;
  }

  async function getMatrix(
    agentId: Types.ObjectId | string,
    nodes: MatrixNode[],
    opts: MatrixOpts,
  ): Promise<{ durationsSec: number[][]; distancesM: number[][]; elements: number }> {
    const n = nodes.length;
    const rowsPerRequest = Math.max(1, Math.floor(env.MATRIX_MAX_ELEMENTS_PER_REQUEST / n));
    const chunks: MatrixNode[][] = [];
    for (let i = 0; i < n; i += rowsPerRequest) chunks.push(nodes.slice(i, i + rowsPerRequest));

    const durationsSec: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
    const distancesM: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

    const results = await Promise.all(chunks.map((origins) => provider.computeRouteMatrix(origins, nodes, opts)));

    let elements = 0;
    for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
      const rowOffset = chunkIdx * rowsPerRequest;
      for (const el of results[chunkIdx]!) {
        elements++;
        const i = rowOffset + el.originIndex;
        const j = el.destinationIndex;
        if (i === j) continue; // diagonal forced to 0
        if (!el.routeExists) {
          throw new AppError('ROUTE_NOT_FOUND', 'No driving route between two stops', {
            from: nodes[i]?.label,
            to: nodes[j]?.label,
          });
        }
        durationsSec[i]![j] = el.durationSec;
        distancesM[i]![j] = el.distanceMeters;
      }
    }

    await incrementUsage(agentId, 'google_matrix_elements', elements);
    return { durationsSec, distancesM, elements };
  }

  async function getPolyline(agentId: Types.ObjectId | string, points: LatLng[], opts: MatrixOpts): Promise<string | null> {
    try {
      const polyline = await provider.computeRoutePolyline(points, opts);
      if (polyline) await incrementUsage(agentId, 'google_routes');
      return polyline;
    } catch {
      return null;
    }
  }

  return { autocomplete, resolvePlace, getMatrix, getPolyline };
}

export type GeoService = ReturnType<typeof createGeoService>;

// Mutable so tests can swap in a FakeGeoProvider (see test/setup.ts); other modules import the
// `geoService` binding (not a destructured copy) so they observe the swap via ESM's live bindings.
export let geoService: GeoService = createGeoService(googleGeoProvider);

export function setGeoProvider(provider: GeoProvider): void {
  geoService = createGeoService(provider);
}
