import type {
  AutocompleteSuggestion,
  GeoProvider,
  LatLng,
  MatrixElement,
  PlaceDetails,
} from '../../src/modules/geo/geo.types.js';

const SPEED_MPS = 20; // ~45 mph, arbitrary constant used only for deterministic test fixtures

function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Test double for GeoProvider: computes the route matrix via haversine distance instead of calling Google. */
export class FakeGeoProvider implements GeoProvider {
  places = new Map<string, PlaceDetails>();

  addPlace(details: PlaceDetails): void {
    this.places.set(details.placeId, details);
  }

  async autocomplete(_input: string, _sessionToken: string, _bias?: LatLng): Promise<AutocompleteSuggestion[]> {
    return [...this.places.values()].map((p) => ({
      placeId: p.placeId,
      mainText: p.formattedAddress.split(',')[0] ?? p.formattedAddress,
      secondaryText: p.formattedAddress,
      fullText: p.formattedAddress,
    }));
  }

  async getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    return this.places.get(placeId) ?? null;
  }

  async computeRouteMatrix(origins: LatLng[], destinations: LatLng[]): Promise<MatrixElement[]> {
    const elements: MatrixElement[] = [];
    origins.forEach((origin, originIndex) => {
      destinations.forEach((destination, destinationIndex) => {
        const distanceMeters = Math.round(haversineMeters(origin, destination));
        elements.push({
          originIndex,
          destinationIndex,
          distanceMeters,
          durationSec: Math.round(distanceMeters / SPEED_MPS),
          routeExists: true,
        });
      });
    });
    return elements;
  }

  async computeRoutePolyline(): Promise<string | null> {
    return null;
  }
}
