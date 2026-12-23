import { DateTime } from 'luxon';
import { monthGrid } from '../../lib/dates.js';
import { cn } from '../../lib/cn.js';
import type { TourSummaryDTO } from '../../api/types.js';
import { STATUS_DOT } from './status.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Heat-mapped month: the more tours, the darker the cell. Tap a day to open it. */
export function MonthGrid({
  month,
  today,
  byDate,
  onSelect,
}: {
  month: string;
  today: string;
  byDate: Map<string, TourSummaryDTO[]>;
  onSelect: (d: string) => void;
}) {
  const inMonth = DateTime.fromISO(month).month;
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-slate-100 text-center text-xs font-medium uppercase text-text-secondary">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-2">
            {w}
          </div>
        ))}
      </div>
      {monthGrid(month).map((week) => (
        <div key={week[0]} className="grid grid-cols-7">
          {week.map((d) => {
            const tours = (byDate.get(d) ?? []).filter((t) => t.status !== 'cancelled');
            const dt = DateTime.fromISO(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelect(d)}
                aria-label={`${d}, ${tours.length} tours`}
                className={cn(
                  'flex h-16 flex-col items-center gap-1 border-t border-slate-100 pt-1.5 hover:bg-slate-50 md:h-24',
                  dt.month !== inMonth && 'opacity-40',
                  tours.length === 1 && 'bg-route/5',
                  tours.length === 2 && 'bg-route/10',
                  tours.length >= 3 && 'bg-route/20',
                )}
              >
                <span className={cn('flex h-6 w-6 items-center justify-center rounded-full text-sm', d === today && 'bg-route font-semibold text-white')}>
                  {dt.day}
                </span>
                <span className="flex items-center gap-0.5">
                  {tours.slice(0, 4).map((t) => (
                    <span key={t.id} className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[t.status])} />
                  ))}
                </span>
                {tours.length > 0 && <span className="hidden text-xs text-text-secondary md:block">{tours.length} {tours.length === 1 ? 'tour' : 'tours'}</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
