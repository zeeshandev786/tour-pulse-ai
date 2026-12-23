import type { RoutingInput, StopInput } from '../routing/types.js';

export type DemoPoint = { lat: number; lng: number };
export type DemoStop = DemoPoint & { id: string; label: string };

const WINDING_FACTOR = 1.35; // roads aren't straight lines
const AVG_SPEED_MPS = 11.2; // ~25 mph

function haversineMeters(a: DemoPoint, b: DemoPoint): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const DEMO_START: DemoPoint = { lat: 30.2672, lng: -97.7431 }; // "Your office"

const DEMO_STOPS: DemoStop[] = [
  { id: 'A', label: '1204 Maple Ave', lat: 30.3072, lng: -97.756 },
  { id: 'B', label: '88 Riverbend Dr', lat: 30.23, lng: -97.76 },
  { id: 'C', label: '415 Cedar Ln', lat: 30.3, lng: -97.71 },
  { id: 'D', label: '2710 Oak Hollow', lat: 30.24, lng: -97.72 },
];

const DEMO_SHOWING_MINUTES = 20;
const DEMO_BUFFER_MINUTES = 10;
const DEMO_START_HOUR = 13; // 1:00 PM, relative — the caller maps this onto a real Date

export function buildDemoInput(): { input: RoutingInput; stops: DemoStop[]; start: DemoPoint } {
  const points = [DEMO_START, ...DEMO_STOPS];
  const durationsSec = points.map((a) =>
    points.map((b) => {
      const distanceM = haversineMeters(a, b) * WINDING_FACTOR;
      return Math.round(distanceM / AVG_SPEED_MPS / 10) * 10;
    }),
  );
  const distancesM = points.map((a) => points.map((b) => haversineMeters(a, b) * WINDING_FACTOR));

  const stops: StopInput[] = DEMO_STOPS.map((s, i) => ({
    id: s.id,
    nodeIndex: i + 1,
    entryIndex: i,
    durationSec: DEMO_SHOWING_MINUTES * 60,
    window: null,
  }));

  const input: RoutingInput = {
    startAtMs: DEMO_START_HOUR * 60 * 60 * 1000,
    bufferSec: DEMO_BUFFER_MINUTES * 60,
    returnToStart: false,
    durationsSec,
    distancesM,
    stops,
    latestEndMs: null,
  };

  return { input, stops: DEMO_STOPS, start: DEMO_START };
}
