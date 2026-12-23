export const METERS_PER_MILE = 1609.344;

export function metersToMiles(meters: number): number {
  return roundTo1(meters / METERS_PER_MILE);
}

export function milesToMeters(miles: number): number {
  return miles * METERS_PER_MILE;
}

export function secondsToMinutes(seconds: number): number {
  return Math.round(seconds / 60);
}

export function minutesToSeconds(minutes: number): number {
  return minutes * 60;
}

export function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}
