import type { NavApp } from './enums.js';

export type LatLng = { lat: number; lng: number };

const GOOGLE_MAX_WAYPOINTS_PER_LINK = 9; // Google Maps dir URLs support up to 9 intermediate waypoints
const GOOGLE_MAX_POINTS_PER_LINK = GOOGLE_MAX_WAYPOINTS_PER_LINK + 2; // + origin + destination

export function navigateToUrl(app: NavApp, dest: LatLng & { placeId?: string | null }): string {
  if (app === 'apple') return `https://maps.apple.com/?daddr=${dest.lat},${dest.lng}&dirflg=d`;
  if (app === 'waze') return `https://waze.com/ul?ll=${dest.lat},${dest.lng}&navigate=yes`;

  const params = new URLSearchParams({ api: '1', destination: `${dest.lat},${dest.lng}`, travelmode: 'driving' });
  if (dest.placeId) params.set('destination_place_id', dest.placeId);
  return `https://www.google.com/maps/dir/?${params}`;
}

function buildGoogleDirUrl(points: LatLng[]): string {
  const origin = points[0]!;
  const destination = points[points.length - 1]!;
  const waypoints = points.slice(1, -1);
  const params = new URLSearchParams({
    api: '1',
    origin: `${origin.lat},${origin.lng}`,
    destination: `${destination.lat},${destination.lng}`,
    travelmode: 'driving',
  });
  if (waypoints.length > 0) params.set('waypoints', waypoints.map((p) => `${p.lat},${p.lng}`).join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
}

/** Splits the full point sequence into overlapping chunks so each link stays within Google's waypoint limit. */
function chunkPoints(points: LatLng[]): LatLng[][] {
  if (points.length <= GOOGLE_MAX_POINTS_PER_LINK) return [points];
  const chunks: LatLng[][] = [];
  let start = 0;
  while (start < points.length - 1) {
    const end = Math.min(start + GOOGLE_MAX_POINTS_PER_LINK - 1, points.length - 1);
    chunks.push(points.slice(start, end + 1));
    start = end;
  }
  return chunks;
}

/** One URL, or several (each continuing where the previous left off) when there are more than 9 waypoints. */
export function fullTourGoogleUrl(origin: LatLng, points: LatLng[], returnToStart: boolean): string[] {
  const all = [origin, ...points, ...(returnToStart ? [origin] : [])];
  return chunkPoints(all).map(buildGoogleDirUrl);
}
