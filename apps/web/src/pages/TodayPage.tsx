import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fullTourGoogleUrl } from '@tourpulse/shared';
import { getAgenda } from '../api/agenda.js';
import { startTour } from '../api/tours.js';
import { queryKeys } from '../api/query-keys.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { StopTimeline } from '../components/tour/StopTimeline.js';
import { SavedBadge } from '../components/tour/SavedBadge.js';
import { ViolationBanner } from '../components/tour/ViolationBanner.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { InstallPrompt } from '../components/pwa/InstallPrompt.js';
import { useAuth } from '../auth/AuthProvider.js';
import { DayStrip } from '../components/calendar/DayStrip.js';
import { useToursByDate } from '../components/calendar/useTours.js';
import { addDays, startOfWeek, todayIn } from '../lib/dates.js';
import { formatDateLabel, formatTime } from '../lib/format.js';

export function TodayPage() {
  const { user } = useAuth();
  const today = todayIn(user?.timezone ?? 'UTC');
  const [params, setParams] = useSearchParams();
  const picked = params.get('date') ?? undefined;
  const setDate = (d?: string) => setParams(d ? { date: d } : {}, { replace: true });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.agenda(picked),
    queryFn: () => getAgenda(picked),
    staleTime: 30_000,
  });
  const date = picked ?? today;
  const week = useToursByDate(startOfWeek(date), addDays(startOfWeek(date), 6));

  const startMutation = useMutation({
    mutationFn: startTour,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.agenda(picked) }),
  });

  return (
    <div>
      <PageHeader
        title={date === today ? `Today · ${formatDateLabel(date)}` : formatDateLabel(date)}
        actions={
          <div className="flex gap-1">
            {date !== today && (
              <Button variant="ghost" size="sm" onClick={() => setDate()}>
                Today
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
                            onClick={() => setDate(addDays(date, -1))}
            >
              <ChevronLeft size={18} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
                            onClick={() => setDate(addDays(date, 1))}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
        }
      />
      <DayStrip selected={date} today={today} byDate={week.byDate} onSelect={(d) => setDate(d === today ? undefined : d)} />
      <InstallPrompt />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {isLoading && <p className="text-text-secondary">Loading…</p>}
        {!isLoading && data?.tours.length === 0 && (
          <EmptyState
            message={date === today ? 'No showings scheduled for today. Click + Add Property to map your first route!' : `No showings on ${formatDateLabel(date)}.`}
            action={
              <Button asChild>
                <Link to="/properties/new">+ Add Property</Link>
              </Button>
            }
          />
        )}
        {data?.tours.map((tour) => {
          const fullTourUrls = fullTourGoogleUrl(
            { lat: tour.startLocation.lat, lng: tour.startLocation.lng },
            tour.stops.map((s) => ({ lat: s.property.lat, lng: s.property.lng })),
            tour.returnToStart,
          );
          return (
            <Card key={tour.id}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-navy">{tour.title}</h2>
                  <p className="tabular-nums text-sm text-text-secondary">
                    {formatTime(tour.startAt, tour.timezone)}
                    {tour.endAt && <> – {formatTime(tour.endAt, tour.timezone)}</>}
                  </p>
                </div>
                {tour.metrics && <SavedBadge minutes={tour.metrics.savedDriveMinutes} />}
              </div>

              <ViolationBanner tour={tour} />

              <div className="mb-3 flex gap-2">
                {tour.status === 'scheduled' && (
                  <Button
                    size="sm"
                    onClick={() => startMutation.mutate(tour.id)}
                    disabled={startMutation.isPending}
                  >
                    Start tour
                  </Button>
                )}
                {fullTourUrls[0] && (
                  <Button size="sm" variant="secondary" asChild>
                    <a href={fullTourUrls[0]} target="_blank" rel="noopener noreferrer">
                      Navigate full tour
                    </a>
                  </Button>
                )}
              </div>

              <StopTimeline tour={tour} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
