import { env } from '../../config/env.js';
import { fetchWithRetry } from '../../lib/fetch-with-retry.js';
import type { LatLng, MatrixElement } from './geo.types.js';

const ROUTES_BASE = 'https://routes.googleapis.com';

type RouteOpts = { trafficAware: boolean; departureTime?: Date };

function waypoint(point: LatLng) {
  return { waypoint: { location: { latLng: { latitude: point.lat, longitude: point.lng } } } };
}

function routingFields(opts: RouteOpts) {
  if (opts.trafficAware && opts.departureTime) {
    return { routingPreference: 'TRAFFIC_AWARE', departureTime: opts.departureTime.toISOString() };
  }
  return { routingPreference: 'TRAFFIC_UNAWARE' };
}

type MatrixResponseElement = {
  originIndex?: number;
  destinationIndex?: number;
  duration?: string;
  distanceMeters?: number;
  condition?: 'ROUTE_EXISTS' | 'ROUTE_NOT_FOUND';
};

export async function computeRouteMatrix(origins: LatLng[], destinations: LatLng[], opts: RouteOpts): Promise<MatrixElement[]> {
  const res = await fetchWithRetry(`${ROUTES_BASE}/distanceMatrix/v2:computeRouteMatrix`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env.GOOGLE_MAPS_SERVER_KEY,
      'X-Goog-FieldMask': 'originIndex,destinationIndex,duration,distanceMeters,status,condition',
    },
    body: JSON.stringify({
      origins: origins.map(waypoint),
      destinations: destinations.map(waypoint),
      travelMode: 'DRIVE',
      units: 'IMPERIAL',
      ...routingFields(opts),
    }),
  });
  const elements = (await res.json()) as MatrixResponseElement[];
  return elements.map((el) => ({
    originIndex: el.originIndex ?? 0,
    destinationIndex: el.destinationIndex ?? 0,
    durationSec: el.duration ? parseInt(el.duration, 10) : 0,
    distanceMeters: el.distanceMeters ?? 0,
    routeExists: el.condition === 'ROUTE_EXISTS',
  }));
}

export async function computeRoutePolyline(points: LatLng[], opts: RouteOpts): Promise<string | null> {
  if (points.length < 2) return null;
  const [origin, ...rest] = points;
  const destination = rest[rest.length - 1]!;
  const intermediates = rest.slice(0, -1);
  try {
    const res = await fetchWithRetry(`${ROUTES_BASE}/directions/v2:computeRoutes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.GOOGLE_MAPS_SERVER_KEY,
        'X-Goog-FieldMask': 'routes.polyline.encodedPolyline',
      },
      body: JSON.stringify({
        origin: waypoint(origin!),
        destination: waypoint(destination),
        intermediates: intermediates.map(waypoint),
        travelMode: 'DRIVE',
        polylineQuality: 'OVERVIEW',
        ...routingFields(opts),
      }),
    });
    const body = (await res.json()) as { routes?: { polyline?: { encodedPolyline?: string } }[] };
    return body.routes?.[0]?.polyline?.encodedPolyline ?? null;
  } catch {
    // polyline is not critical for the schedule — the map falls back to straight segments
    return null;
  }
}
