import type { LocationDoc } from '../../lib/location.schema.js';

export type LatLng = { lat: number; lng: number };

export type AutocompleteSuggestion = { placeId: string; mainText: string; secondaryText: string; fullText: string };

export type PlaceDetails = LocationDoc & { placeId: string };

export type MatrixElement = {
  originIndex: number;
  destinationIndex: number;
  durationSec: number;
  distanceMeters: number;
  routeExists: boolean;
};

export interface GeoProvider {
  autocomplete(input: string, sessionToken: string, bias?: LatLng): Promise<AutocompleteSuggestion[]>;
  getPlaceDetails(placeId: string, sessionToken?: string): Promise<PlaceDetails | null>;
  computeRouteMatrix(
    origins: LatLng[],
    destinations: LatLng[],
    opts: { trafficAware: boolean; departureTime?: Date },
  ): Promise<MatrixElement[]>;
  computeRoutePolyline(points: LatLng[], opts: { trafficAware: boolean; departureTime?: Date }): Promise<string | null>;
}
