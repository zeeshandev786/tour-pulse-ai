import type { StopStatus, TourStatus } from '@tourpulse/shared';
import { AppError } from '../../lib/errors.js';
import type { TourDoc } from './tour.model.js';

const tourTransitions: Record<TourStatus, TourStatus[]> = {
  draft: ['scheduled', 'cancelled'],
  scheduled: ['draft', 'in_progress', 'completed', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function assertTransition(from: TourStatus, to: TourStatus): void {
  if (!tourTransitions[from].includes(to)) {
    throw new AppError('INVALID_STATUS_TRANSITION', `Cannot move a tour from ${from} to ${to}`);
  }
}

const stopTransitions: Record<StopStatus, StopStatus[]> = {
  pending: ['done', 'skipped'],
  done: ['pending'],
  skipped: ['pending'],
};

export function assertStopTransition(from: StopStatus, to: StopStatus): void {
  if (from === to) return;
  if (!stopTransitions[from].includes(to)) {
    throw new AppError('INVALID_STATUS_TRANSITION', `Cannot move a stop from ${from} to ${to}`);
  }
}

/** First stop marked done moves a scheduled tour to in_progress; all done/skipped completes it. */
export function deriveStatusAfterStopUpdate(tour: TourDoc): TourStatus {
  const allSettled = tour.stops.every((s) => s.status === 'done' || s.status === 'skipped');
  if (allSettled) return 'completed';
  const anyDone = tour.stops.some((s) => s.status === 'done');
  if (anyDone && tour.status === 'scheduled') return 'in_progress';
  return tour.status;
}

/** Only agentNotes may change once a tour is completed/cancelled (plus mileage, handled separately). */
export function assertTourMutable(tour: TourDoc, input?: Record<string, unknown>): void {
  if (tour.status !== 'completed' && tour.status !== 'cancelled') return;
  const changedKeys = input ? Object.keys(input).filter((k) => input[k] !== undefined) : [];
  if (changedKeys.length > 0 && changedKeys.every((k) => k === 'agentNotes')) return;
  throw new AppError('TOUR_NOT_EDITABLE', 'This tour can no longer be edited');
}
