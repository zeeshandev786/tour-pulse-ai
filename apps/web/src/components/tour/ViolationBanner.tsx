import type { TourDTO } from '../../api/types.js';
import { formatHHmm, formatTime } from '../../lib/format.js';

export function ViolationBanner({ tour }: { tour: TourDTO }) {
  if (tour.feasible || tour.violations.length === 0) return null;

  const stopsById = new Map(tour.stops.map((s) => [s.id, s]));

  return (
    <div className="space-y-1 rounded-[var(--radius-card)] border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
      {tour.violations.map((v, i) => {
        if (v.kind === 'past_midnight') {
          return <p key={i}>This tour runs past midnight by {v.lateMinutes} min. Start earlier or remove a stop.</p>;
        }
        const stop = v.stopId ? stopsById.get(v.stopId) : undefined;
        if (!stop) return null;
        const closeTime = stop.window ? formatHHmm(stop.window.to) : null;
        return (
          <p key={i}>
            {stop.plannedStartAt && formatTime(stop.plannedStartAt, tour.timezone)} showing at {stop.property.formattedAddress} ends{' '}
            {v.lateMinutes} min after it closes{closeTime ? ` (${closeTime})` : ''}. Start earlier or shorten a showing.
          </p>
        );
      })}
    </div>
  );
}
