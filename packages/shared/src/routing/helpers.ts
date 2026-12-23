import type { StopInput } from './types.js';

export function orderByEntry(stops: StopInput[]): string[] {
  return [...stops].sort((a, b) => a.entryIndex - b.entryIndex).map((s) => s.id);
}

/** Moves the stop id at fromIdx to toIdx, for drag & drop reordering. */
export function moveStop(order: string[], fromIdx: number, toIdx: number): string[] {
  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved!);
  return next;
}
