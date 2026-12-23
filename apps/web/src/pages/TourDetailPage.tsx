import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { fullTourGoogleUrl } from '@tourpulse/shared';
import * as toursApi from '../api/tours.js';
import { queryKeys } from '../api/query-keys.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { StopTimeline } from '../components/tour/StopTimeline.js';
import { SavedBadge } from '../components/tour/SavedBadge.js';
import { ViolationBanner } from '../components/tour/ViolationBanner.js';
import { TourMap } from '../components/map/TourMap.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';
import { formatTime } from '../lib/format.js';

export function TourDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [adjustingMiles, setAdjustingMiles] = useState(false);
  const [milesInput, setMilesInput] = useState('');

  const { data: tour, isLoading } = useQuery({ queryKey: queryKeys.tour(id!), queryFn: () => toursApi.getTour(id!) });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: queryKeys.tour(id!) });
    queryClient.invalidateQueries({ queryKey: queryKeys.tours({}) });
  }

  const startMutation = useMutation({ mutationFn: () => toursApi.startTour(id!), onSuccess: invalidate });
  const completeMutation = useMutation({ mutationFn: () => toursApi.completeTour(id!), onSuccess: invalidate });
  const cancelMutation = useMutation({ mutationFn: () => toursApi.cancelTour(id!), onSuccess: invalidate });
  const deleteMutation = useMutation({ mutationFn: () => toursApi.deleteTour(id!), onSuccess: () => navigate('/schedule') });
  const mileageMutation = useMutation({
    mutationFn: (overrideMiles: number | null) => toursApi.setMileageOverride(id!, { overrideMiles }),
    onSuccess: () => {
      invalidate();
      setAdjustingMiles(false);
    },
  });

  if (isLoading || !tour) return <p className="p-6 text-text-secondary">Loading…</p>;

  const fullTourUrls = fullTourGoogleUrl(
    { lat: tour.startLocation.lat, lng: tour.startLocation.lng },
    tour.stops.map((s) => ({ lat: s.property.lat, lng: s.property.lng })),
    tour.returnToStart,
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <PageHeader
        title={tour.title}
        actions={
          (tour.status === 'draft' || tour.status === 'cancelled') && (
            <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate()}>
              Delete
            </Button>
          )
        }
      />

      <Card className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="tabular-nums text-text">
            {formatTime(tour.startAt, tour.timezone)}
            {tour.endAt && <> – {formatTime(tour.endAt, tour.timezone)}</>}
          </p>
          {tour.metrics && <SavedBadge minutes={tour.metrics.savedDriveMinutes} />}
        </div>

        <ViolationBanner tour={tour} />

        <div className="h-64 overflow-hidden rounded-[var(--radius-card)]">
          <TourMap tour={tour} />
        </div>

        <div className="flex flex-wrap gap-2">
          {tour.status === 'draft' && (
            <Button size="sm" variant="secondary" asChild>
              <Link to={`/tours/${tour.id}/edit`}>Edit</Link>
            </Button>
          )}
          {tour.status === 'scheduled' && (
            <Button size="sm" onClick={() => startMutation.mutate()}>
              Start
            </Button>
          )}
          {tour.status === 'in_progress' && (
            <Button size="sm" onClick={() => completeMutation.mutate()}>
              Complete
            </Button>
          )}
          {(tour.status === 'draft' || tour.status === 'scheduled') && (
            <Button size="sm" variant="secondary" onClick={() => cancelMutation.mutate()}>
              Cancel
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

        {tour.status === 'completed' && (
          <div className="rounded-[var(--radius-card)] bg-slate-50 p-3">
            {!adjustingMiles ? (
              <div className="flex items-center justify-between">
                <span className="tabular-nums text-sm text-text">
                  Mileage: {tour.mileage.effectiveMiles} mi {tour.mileage.overrideMiles == null && '(planned)'}
                </span>
                <button
                  type="button"
                  className="text-sm text-route"
                  onClick={() => {
                    setMilesInput(String(tour.mileage.effectiveMiles ?? ''));
                    setAdjustingMiles(true);
                  }}
                >
                  Adjust miles
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input type="number" step="0.1" value={milesInput} onChange={(e) => setMilesInput(e.target.value)} className="w-28" />
                <Button size="sm" onClick={() => mileageMutation.mutate(milesInput ? Number(milesInput) : null)}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setAdjustingMiles(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="mt-4">
        <StopTimeline tour={tour} />
      </div>
    </div>
  );
}
