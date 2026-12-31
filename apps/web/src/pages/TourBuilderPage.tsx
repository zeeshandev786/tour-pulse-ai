import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider.js';
import { ApiError } from '../api/client.js';
import * as toursApi from '../api/tours.js';
import { queryKeys } from '../api/query-keys.js';
import type { ClientDTO, PropertyDTO, PropertySummaryDTO, TourDTO } from '../api/types.js';
import { AddressAutocomplete, type AddressSelection } from '../components/address/AddressAutocomplete.js';
import { ClientPicker } from '../components/client/ClientPicker.js';
import { PropertyPicker } from '../components/property/PropertyPicker.js';
import { StopEditorRow, type StopDraft } from '../components/tour/StopEditorRow.js';
import { SortableStopList } from '../components/tour/SortableStopList.js';
import { SavedBadge } from '../components/tour/SavedBadge.js';
import { ViolationBanner } from '../components/tour/ViolationBanner.js';
import { TourMap } from '../components/map/TourMap.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { formatTime, toLocalHHmm } from '../lib/format.js';

function stopFromProperty(p: PropertySummaryDTO | PropertyDTO, defaultDuration: number): StopDraft {
  return { propertyId: p.id, address: p.label || p.location.formattedAddress, durationMinutes: defaultDuration, window: null };
}

/** Extracts a human-readable message from an API error.
 *  For VALIDATION_ERROR responses, joins the individual field issues so the
 *  user can see exactly what went wrong (e.g. "stops: Array must contain at
 *  least 1 element") instead of the generic "Invalid input". */
function formatApiError(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  if (err.code === 'VALIDATION_ERROR') {
    const issues = (err.details as { issues?: { path: string; message: string }[] } | undefined)?.issues;
    if (issues?.length) {
      return issues.map((i) => (i.path ? `${i.path}: ${i.message}` : i.message)).join('. ');
    }
  }
  return err.message || fallback;
}

export function TourBuilderPage() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [tourId, setTourId] = useState<string | null>(routeId ?? null);
  const [localDate, setLocalDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [client, setClient] = useState<ClientDTO | null>(null);
  const [startLocation, setStartLocation] = useState<AddressSelection | null>(null);
  const [returnToStart, setReturnToStart] = useState(user?.preferences.returnToStartDefault ?? true);
  const [bufferMinutes, setBufferMinutes] = useState(user?.preferences.bufferMinutes ?? 15);
  const [stopDrafts, setStopDrafts] = useState<StopDraft[]>([]);
  const [optimizedTour, setOptimizedTour] = useState<TourDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmViolations, setConfirmViolations] = useState(false);
  const [stopsError, setStopsError] = useState<string | null>(null);

  const existingTourQuery = useQuery({
    queryKey: queryKeys.tour(routeId ?? ''),
    queryFn: () => toursApi.getTour(routeId!),
    enabled: Boolean(routeId),
  });

  useEffect(() => {
    const tour = existingTourQuery.data;
    if (!tour) return;
    setLocalDate(tour.localDate);
    setStartTime(tour.startTime);
    setClient(tour.client);
    setReturnToStart(tour.returnToStart);
    setBufferMinutes(tour.bufferMinutes);
    setStopDrafts(
      tour.stops.map((s) => ({
        propertyId: s.propertyId,
        address: s.property.label || s.property.formattedAddress,
        durationMinutes: s.durationMinutes,
        window: s.window,
      })),
    );
    setOptimizedTour(tour);
  }, [existingTourQuery.data]);

  const maxStops = 10;
  const defaultDuration = user?.preferences.defaultShowingMinutes ?? 30;

  function addProperty(p: PropertySummaryDTO | PropertyDTO) {
    if (stopDrafts.some((s) => s.propertyId === p.id) || stopDrafts.length >= maxStops) return;
    setStopDrafts((prev) => [...prev, stopFromProperty(p, defaultDuration)]);
    setStopsError(null);
  }

  async function ensureTour(): Promise<string> {
    if (tourId) {
      await toursApi.replaceStops(tourId, {
        stops: stopDrafts.map((s) => ({ propertyId: s.propertyId, durationMinutes: s.durationMinutes, window: s.window })),
      });
      return tourId;
    }
    const tour = await toursApi.createTour({
      localDate,
      startTime,
      clientId: client?.id ?? null,
      startLocation: startLocation ? { placeId: startLocation.placeId, sessionToken: startLocation.sessionToken } : undefined,
      returnToStart,
      bufferMinutes,
      stops: stopDrafts.map((s) => ({ propertyId: s.propertyId, durationMinutes: s.durationMinutes, window: s.window })),
    });
    setTourId(tour.id);
    return tour.id;
  }

  const optimizeMutation = useMutation({
    mutationFn: async () => {
      const id = await ensureTour();
      return toursApi.optimizeTour(id);
    },
    onSuccess: ({ tour }) => {
      setError(null);
      setOptimizedTour(tour);
      queryClient.invalidateQueries({ queryKey: queryKeys.tours({}) });
    },
    onError: (err) => setError(formatApiError(err, 'Could not optimize this route.')),
  });

  const reorderMutation = useMutation({
    mutationFn: (stopIds: string[]) => toursApi.setOrder(tourId!, { stopIds }),
    onSuccess: (tour) => setOptimizedTour(tour),
  });

  const useSuggestedTimeMutation = useMutation({
    mutationFn: (hhmm: string) => toursApi.updateTour(tourId!, { startTime: hhmm }),
    onSuccess: (tour) => {
      setOptimizedTour(tour);
      setStartTime(tour.startTime);
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: (acknowledgeViolations: boolean) => toursApi.scheduleTour(tourId!, { acknowledgeViolations }),
    onSuccess: (tour) => navigate(`/tours/${tour.id}`),
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'TOUR_NOT_READY' && optimizedTour && !optimizedTour.feasible) {
        setConfirmViolations(true);
        return;
      }
      setError(formatApiError(err, 'Could not schedule this tour.'));
    },
  });

  async function saveAsDraft() {
    if (stopDrafts.length === 0) {
      setStopsError('Add at least 1 property to your tour.');
      return;
    }
    const id = tourId ?? (await ensureTour().catch((err) => {
      setError(formatApiError(err, 'Could not save this tour.'));
      return null;
    }));
    if (id) navigate(`/tours/${id}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <PageHeader title={routeId ? 'Edit tour' : 'New tour'} />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold text-navy">Tour details</h2>
          <div>
            <Label htmlFor="localDate">Date</Label>
            <Input id="localDate" type="date" value={localDate} onChange={(e) => setLocalDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="startTime">Start time</Label>
            <Input id="startTime" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <Label>Client</Label>
            <ClientPicker value={client} onChange={setClient} />
          </div>
          <div>
            <Label>Start from</Label>
            <AddressAutocomplete
              initialDisplayText={user?.preferences.startLocation?.formattedAddress}
              onSelect={setStartLocation}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-text">
            <input type="checkbox" checked={returnToStart} onChange={(e) => setReturnToStart(e.target.checked)} />
            Return to start
          </label>
          <div>
            <Label htmlFor="bufferMinutes">Buffer between showings (min)</Label>
            <Input
              id="bufferMinutes"
              type="number"
              min={0}
              max={60}
              value={bufferMinutes}
              onChange={(e) => setBufferMinutes(Number(e.target.value))}
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold text-navy">Properties to show ({stopDrafts.length}/{maxStops})</h2>
          <PropertyPicker onPick={addProperty} disabled={stopDrafts.length >= maxStops} />
          {stopsError && <p className="text-sm text-danger">{stopsError}</p>}
          <div className="space-y-2">
            {stopDrafts.map((stop) => (
              <StopEditorRow
                key={stop.propertyId}
                stop={stop}
                onChange={(next) => setStopDrafts((prev) => prev.map((s) => (s.propertyId === stop.propertyId ? next : s)))}
                onRemove={() => setStopDrafts((prev) => prev.filter((s) => s.propertyId !== stop.propertyId))}
              />
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 flex justify-end">
        <Button onClick={() => optimizeMutation.mutate()} disabled={stopDrafts.length === 0 || optimizeMutation.isPending}>
          {optimizedTour?.orderMode === 'optimized' ? 'Re-optimize' : 'Optimize route'}
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {optimizedTour && (
        <Card className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-text-secondary">
                {optimizedTour.orderMode === 'optimized' ? 'Optimized' : optimizedTour.orderMode === 'manual' ? 'Custom order' : 'Entry order'}
              </span>
              {optimizedTour.metrics && (
                <span className="tabular-nums ml-2 text-sm text-text">
                  Driving {optimizedTour.metrics.driveMinutes} min · {optimizedTour.metrics.miles} mi
                </span>
              )}
            </div>
            {optimizedTour.metrics && <SavedBadge minutes={optimizedTour.metrics.savedDriveMinutes} />}
          </div>

          <ViolationBanner tour={optimizedTour} />

          {optimizedTour.suggestedStartAt && optimizedTour.suggestedStartAt !== optimizedTour.startAt && (
            <p className="text-sm text-text-secondary">
              You can leave at {formatTime(optimizedTour.suggestedStartAt, optimizedTour.timezone)} and still be on time.{' '}
              <button
                type="button"
                className="text-route underline"
                onClick={() => useSuggestedTimeMutation.mutate(toLocalHHmm(optimizedTour.suggestedStartAt!, optimizedTour.timezone))}
              >
                Use this time
              </button>
            </p>
          )}

          <div className="h-64 overflow-hidden rounded-[var(--radius-card)]">
            <TourMap tour={optimizedTour} />
          </div>

          <SortableStopList tour={optimizedTour} onReorder={(stopIds) => reorderMutation.mutate(stopIds)} />
        </Card>
      )}

      <div className="mt-6 flex justify-between gap-3">
        <Button variant="secondary" onClick={saveAsDraft}>
          Save as draft
        </Button>
        <Button onClick={() => scheduleMutation.mutate(false)} disabled={!optimizedTour || optimizedTour.needsRecompute}>
          Schedule tour
        </Button>
      </div>

      {confirmViolations && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <Card className="max-w-sm">
            <p className="text-text">This tour has schedule violations. Schedule it anyway?</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmViolations(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setConfirmViolations(false);
                  scheduleMutation.mutate(true);
                }}
              >
                Schedule anyway
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
