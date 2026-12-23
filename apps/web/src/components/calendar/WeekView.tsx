import { Link } from 'react-router';
import { DateTime } from 'luxon';
import { addDays, startOfWeek } from '../../lib/dates.js';
import { formatHHmm } from '../../lib/format.js';
import { cn } from '../../lib/cn.js';
import type { TourSummaryDTO } from '../../api/types.js';
import { STATUS_DOT } from './status.js';

/** 7 day cards (columns on desktop, stacked on phones); empty days are shown as "Free". */
export function WeekView({
  week,
  today,
  byDate,
  onSelect,
}: {
  week: string;
  today: string;
  byDate: Map<string, TourSummaryDTO[]>;
  onSelect: (d: string) => void;
}) {
  const start = startOfWeek(week);
  return (
    <div className="grid gap-2 md:grid-cols-7">
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
        const tours = (byDate.get(d) ?? []).filter((t) => t.status !== 'cancelled');
        const dt = DateTime.fromISO(d);
        return (
          <div key={d} className={cn('flex gap-3 rounded-[var(--radius-card)] bg-white p-3 shadow-sm md:flex-col md:gap-2', d === today && 'ring-2 ring-route')}>
            <button type="button" onClick={() => onSelect(d)} className="w-12 shrink-0 text-left md:w-auto">
              <span className="block text-xs uppercase text-text-secondary">{dt.toFormat('ccc')}</span>
              <span className={cn('text-xl font-semibold', d === today ? 'text-route' : 'text-navy')}>{dt.day}</span>
            </button>
            <div className="min-w-0 flex-1 space-y-1.5">
              {tours.length === 0 && <p className="py-1 text-sm text-slate-400">Free</p>}
              {tours.map((t) => (
                <Link key={t.id} to={`/tours/${t.id}`} className="flex items-start gap-1.5 rounded-lg bg-surface p-2 text-xs hover:bg-slate-100">
                  <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', STATUS_DOT[t.status])} />
                  <span className="min-w-0">
                    <span className="block tabular-nums font-medium text-text">{formatHHmm(t.startTime)}</span>
                    <span className="block truncate text-text-secondary">{t.title}</span>
                    <span className="block text-text-secondary">{t.stopsCount} stops</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
