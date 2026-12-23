// Times are Unix epoch milliseconds; durations are seconds. Converting to/from Date and timezones
// happens outside this engine (see 06_routing_engine.md).

export type TimeWindow = { fromMs: number; toMs: number };

export type StopInput = {
  id: string; // stopId
  nodeIndex: number; // index in the matrix (1..n); 0 is the start point
  entryIndex: number; // order the agent entered the stop in (0..n-1), for the baseline
  durationSec: number;
  window: TimeWindow | null;
};

export type RoutingInput = {
  startAtMs: number;
  bufferSec: number;
  returnToStart: boolean;
  durationsSec: number[][]; // [from][to], square (n+1)x(n+1), diagonal = 0
  distancesM: number[][];
  stops: StopInput[];
  latestEndMs: number | null; // 23:59:59 of the tour's local day; null = unbounded
};

export type ScheduledStop = {
  id: string;
  arrivalMs: number;
  startMs: number;
  endMs: number;
  waitSec: number;
  driveSecFromPrev: number;
  distanceMFromPrev: number;
  lateSec: number; // 0 if the window was respected
};

export type Violation =
  | { kind: 'window_start_after_close'; stopId: string; lateSec: number }
  | { kind: 'past_midnight'; stopId: string | null; lateSec: number };

export type ScheduleResult = {
  order: string[]; // stopIds in visiting order
  stops: ScheduledStop[];
  returnDriveSec: number; // 0 if !returnToStart
  returnDistanceM: number;
  endMs: number; // end of the last showing, or arrival back at start if returnToStart
  driveSec: number; // sum of all legs, including the return leg
  distanceM: number;
  totalLateSec: number; // sum of window lateness only (not past-midnight overage)
  feasible: boolean;
  violations: Violation[];
  suggestedStartAtMs: number; // could leave later if the first stop has wait time
};

export type OptimizeMethod = 'exact' | 'exact_soft';

export type OptimizeResult = ScheduleResult & {
  method: OptimizeMethod; // exact_soft: no order fits every window; lateness was minimized instead
};

export type RoutingErrorCode = 'INVALID_MATRIX' | 'INVALID_ORDER' | 'TOO_MANY_STOPS' | 'INVALID_WINDOW';

export class RoutingInputError extends Error {
  code: RoutingErrorCode;
  constructor(code: RoutingErrorCode, message: string) {
    super(message);
    this.name = 'RoutingInputError';
    this.code = code;
  }
}
