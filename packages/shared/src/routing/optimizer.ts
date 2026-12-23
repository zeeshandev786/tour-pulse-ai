import type { OptimizeMethod, OptimizeResult, RoutingInput } from './types.js';
import { validateInput } from './validate.js';
import { buildSchedule } from './schedule.js';

type Label = {
  timeMs: number;
  drive: number; // seconds
  late: number; // seconds, always 0 in hard mode
  last: number; // index into input.stops
  parent: Label | null;
};

function dominates(a: Label, b: Label): boolean {
  return (
    a.timeMs <= b.timeMs &&
    a.drive <= b.drive &&
    a.late <= b.late &&
    (a.timeMs < b.timeMs || a.drive < b.drive || a.late < b.late)
  );
}

function insertPareto(front: Map<number, Label[]>, key: number, label: Label): void {
  const list = front.get(key);
  if (!list) {
    front.set(key, [label]);
    return;
  }
  if (list.some((existing) => dominates(existing, label))) return;
  front.set(
    key,
    list.filter((existing) => !dominates(label, existing)).concat(label),
  );
}

function frontKey(mask: number, last: number, n: number): number {
  return mask * n + last;
}

function popcount(x: number): number {
  let count = 0;
  while (x) {
    count += x & 1;
    x >>= 1;
  }
  return count;
}

function reconstructOrder(label: Label): number[] {
  const order: number[] = [];
  for (let l: Label | null = label; l; l = l.parent) order.push(l.last);
  return order.reverse();
}

/** Runs the DP once in the given mode; returns the best label for the full mask, or null if none exists. */
function solve(input: RoutingInput, mode: 'hard' | 'soft'): Label | null {
  const n = input.stops.length;
  const D = input.durationsSec;
  const nodeOf = (j: number) => input.stops[j]!.nodeIndex;

  function extend(label: Label | null, j: number): Label | null {
    const prevNode = label ? nodeOf(label.last) : 0;
    const t = label ? label.timeMs : input.startAtMs;
    const stop = input.stops[j]!;
    const drive = D[prevNode]![nodeOf(j)]!;
    const arrivalMs = t + drive * 1000;
    const earliestStartMs = arrivalMs + input.bufferSec * 1000;
    const startMs = stop.window ? Math.max(earliestStartMs, stop.window.fromMs) : earliestStartMs;
    const endMs = startMs + stop.durationSec * 1000;
    const lateSec = stop.window ? Math.max(0, endMs - stop.window.toMs) / 1000 : 0;
    if (mode === 'hard' && lateSec > 0) return null;
    return {
      timeMs: endMs,
      drive: (label?.drive ?? 0) + drive,
      late: (label?.late ?? 0) + lateSec,
      last: j,
      parent: label,
    };
  }

  const front = new Map<number, Label[]>();
  for (let j = 0; j < n; j++) {
    const label = extend(null, j);
    if (label) insertPareto(front, frontKey(1 << j, j, n), label);
  }

  const masksByPopcount = Array.from({ length: (1 << n) - 1 }, (_, i) => i + 1).sort(
    (a, b) => popcount(a) - popcount(b),
  );
  for (const mask of masksByPopcount) {
    for (let last = 0; last < n; last++) {
      if (!(mask & (1 << last))) continue;
      const labels = front.get(frontKey(mask, last, n));
      if (!labels) continue;
      for (const label of labels) {
        for (let j = 0; j < n; j++) {
          if (mask & (1 << j)) continue;
          const next = extend(label, j);
          if (next) insertPareto(front, frontKey(mask | (1 << j), j, n), next);
        }
      }
    }
  }

  const full = (1 << n) - 1;
  const candidates: Label[] = [];
  for (let last = 0; last < n; last++) {
    candidates.push(...(front.get(frontKey(full, last, n)) ?? []));
  }
  if (candidates.length === 0) return null;

  type Scored = { label: Label; late: number; totalDrive: number; finish: number; entrySeq: number[] };
  const scored: Scored[] = candidates.map((label) => {
    const returnDrive = input.returnToStart ? D[nodeOf(label.last)]![0]! : 0;
    const totalDrive = label.drive + returnDrive;
    const finish = label.timeMs + returnDrive * 1000;
    const entrySeq = reconstructOrder(label).map((j) => input.stops[j]!.entryIndex);
    return { label, late: label.late, totalDrive, finish, entrySeq };
  });

  const eligible =
    input.latestEndMs != null && mode === 'hard' ? scored.filter((c) => c.finish <= input.latestEndMs!) : scored;
  if (eligible.length === 0) return null;

  function compareEntrySeq(a: number[], b: number[]): number {
    for (let i = 0; i < a.length; i++) {
      if (a[i]! !== b[i]!) return a[i]! - b[i]!;
    }
    return 0;
  }

  let best = eligible[0]!;
  for (const c of eligible.slice(1)) {
    const cmp =
      c.late - best.late ||
      c.totalDrive - best.totalDrive ||
      c.finish - best.finish ||
      compareEntrySeq(c.entrySeq, best.entrySeq);
    if (cmp < 0) best = c;
  }
  return best.label;
}

export function optimize(input: RoutingInput): OptimizeResult {
  validateInput(input);

  let method: OptimizeMethod = 'exact';
  let bestLabel = solve(input, 'hard');
  if (!bestLabel) {
    method = 'exact_soft';
    bestLabel = solve(input, 'soft');
  }

  const order = bestLabel ? reconstructOrder(bestLabel).map((j) => input.stops[j]!.id) : [];
  const schedule = buildSchedule(input, order);
  return { ...schedule, method };
}
