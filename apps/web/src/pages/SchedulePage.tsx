import { Link, useNavigate, useSearchParams } from 'react-router';
import { DateTime } from 'luxon';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { DayStrip } from '../components/calendar/DayStrip.js';
import { MonthGrid } from '../components/calendar/MonthGrid.js';
import { TourRow } from '../components/calendar/TourRow.js';
import { WeekView } from '../components/calendar/WeekView.js';
import { useToursByDate } from '../components/calendar/useTours.js';
import { Button } from '../components/ui/button.js';
import { addDays, addMonths, monthGrid, startOfMonth, startOfWeek, todayIn } from '../lib/dates.js';
import { formatDateLabel } from '../lib/format.js';
import { cn } from '../lib/cn.js';

const VIEWS = ['day', 'week', 'month'] as const;
type View = (typeof VIEWS)[number];

export function SchedulePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayIn(user?.timezone ?? 'UTC');
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.find((v) => v === params.get('view')) ?? 'week';
  const date = params.get('date') ?? today;
  const go = (next: { view?: View; date?: string }) => {
    const v = next.view ?? view;
    const d = next.date ?? date;
    setParams(v === 'week' && d === today ? {} : { view: v, date: d }, { replace: true });
  };

  // Month needs the whole grid (leading/trailing days); day and week share the week range.
  const grid = monthGrid(date);
  const from = view === 'month' ? grid[0]![0]! : startOfWeek(date);
  const to = view === 'month' ? grid.at(-1)![6]! : addDays(startOfWeek(date), 6);
  const { byDate, isLoading, isFetching, data } = useToursByDate(from, to);

  const sameSpan = (a: string, b: string) =>
    view === 'day' ? a === b : view === 'week' ? startOfWeek(a) === startOfWeek(b) : startOfMonth(a) === startOfMonth(b);
  // Landing back on the current week/month snaps to today, so the "Today" button hides and the anchor is never a stray 1st/Monday.
  const step = (dir: 1 | -1) => {
    const next = view === 'day' ? addDays(date, dir) : view === 'week' ? addDays(date, 7 * dir) : addMonths(date, dir);
    go({ date: sameSpan(next, today) ? today : next });
  };
  const label =
    view === 'day'
      ? formatDateLabel(date)
      : view === 'week'
        ? `${DateTime.fromISO(startOfWeek(date)).toFormat('LLL d')} – ${DateTime.fromISO(addDays(startOfWeek(date), 6)).toFormat('LLL d')}`
        : DateTime.fromISO(startOfMonth(date)).toFormat('LLLL yyyy');
  const isCurrent = sameSpan(date, today);
  const dayTours = byDate.get(date) ?? [];

  return (
    <div>
      <PageHeader
        title="Schedule"
        actions={
          <Button size="sm" onClick={() => navigate('/tours/new')}>
            New tour
          </Button>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
        <div role="tablist" className="flex rounded-lg bg-slate-100 p-0.5 text-sm">
          {VIEWS.map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={v === view}
              onClick={() => go({ view: v })}
              className={cn('rounded-md px-3 py-1 font-medium capitalize', v === view ? 'bg-white text-navy shadow-sm' : 'text-text-secondary')}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {!isCurrent && (
            <Button variant="ghost" size="sm" onClick={() => go({ date: today })}>
              Today
            </Button>
          )}
          <Button variant="ghost" size="sm" aria-label="Previous" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </Button>
          <span className="min-w-28 text-center text-sm font-semibold text-navy">{label}</span>
          <Button variant="ghost" size="sm" aria-label="Next" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </Button>
        </div>
      </div>
      {view === 'day' && <DayStrip selected={date} today={today} byDate={byDate} onSelect={(d) => go({ date: d })} />}

      <div className={cn('mx-auto max-w-5xl space-y-3 px-4 py-4', isFetching && !isLoading && 'opacity-60')}>
        {isLoading && <p className="text-text-secondary">Loading…</p>}
        {view === 'month' && <MonthGrid month={date} today={today} byDate={byDate} onSelect={(d) => go({ view: 'day', date: d })} />}
        {view === 'week' && <WeekView week={date} today={today} byDate={byDate} onSelect={(d) => go({ view: 'day', date: d })} />}
        {view === 'day' && (
          <>
            {!isLoading && dayTours.length === 0 && (
              <EmptyState
                message={date === today ? 'Nothing scheduled today' : `Nothing scheduled for ${formatDateLabel(date)}`}
                action={
                  <Button asChild>
                    <Link to="/tours/new">Plan a tour</Link>
                  </Button>
                }
              />
            )}
            {dayTours.map((t) => (
              <TourRow key={t.id} tour={t} />
            ))}
            {dayTours.length > 0 && (
              <Button variant="secondary" size="sm" asChild>
                <Link to={`/today?date=${date}`}>Open day agenda</Link>
              </Button>
            )}
          </>
        )}
        {view !== 'day' && !isLoading && data?.items.length === 0 && (
          <p className="text-center text-sm text-text-secondary">No tours in this period.</p>
        )}
      </div>
    </div>
  );
}
