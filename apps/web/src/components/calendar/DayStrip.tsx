import { DateTime } from 'luxon';
import { addDays, startOfWeek } from '../../lib/dates.js';
import { cn } from '../../lib/cn.js';
import type { TourSummaryDTO } from '../../api/types.js';
import { STATUS_DOT } from './status.js';

/** Week strip: weekday + number + one dot per tour, so busy days are visible at a glance. */
export function DayStrip({
  selected,
  today,
  byDate,
  onSelect,
}: {
  selected: string;
  today: string;
  byDate: Map<string, TourSummaryDTO[]>;
  onSelect: (d: string) => void;
}) {
  const start = startOfWeek(selected);
  return (
    <div className="grid grid-cols-7 gap-1 border-b border-slate-200 bg-white px-2 py-2 md:px-6">
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
        const tours = (byDate.get(d) ?? []).filter((t) => t.status !== 'cancelled');
        const isSel = d === selected;
        return (
          <button
            key={d}
            type="button"
            onClick={() => onSelect(d)}
            aria-current={d === today ? 'date' : undefined}
            className={cn(
              'flex flex-col items-center rounded-xl py-1.5 text-xs transition-colors',
              isSel ? 'bg-navy text-white' : 'text-text-secondary hover:bg-slate-100',
            )}
          >
            <span className="uppercase">{DateTime.fromISO(d).toFormat('ccc')}</span>
            <span
              className={cn(
                'mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
                d === today && !isSel && 'bg-route text-white',
                d === today && isSel && 'ring-2 ring-white/60',
              )}
            >
              {DateTime.fromISO(d).day}
            </span>
            <span className="mt-1 flex h-2 items-center gap-0.5">
              {tours.slice(0, 4).map((t) => (
                <span key={t.id} className={cn('h-1.5 w-1.5 rounded-full', isSel ? 'bg-white' : STATUS_DOT[t.status])} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
