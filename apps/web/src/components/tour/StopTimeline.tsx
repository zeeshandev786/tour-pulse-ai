import type { TourDTO } from '../../api/types.js';
import { StopCard } from './StopCard.js';

export function StopTimeline({ tour }: { tour: TourDTO }) {
  return (
    <div className="space-y-0">
      {tour.stops.map((stop, i) => (
        <div key={stop.id}>
          <StopCard tour={tour} stop={stop} index={i} />
          {i < tour.stops.length - 1 && (
            <div className="flex items-center gap-2 py-2 pl-3.5">
              <div className="h-6 w-0.5 bg-slate-300" />
              {stop.driveMinutesFromPrev != null && (
                <span className="tabular-nums text-xs text-text-secondary">
                  {tour.stops[i + 1]!.driveMinutesFromPrev} min · {tour.stops[i + 1]!.distanceMilesFromPrev} mi drive
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
