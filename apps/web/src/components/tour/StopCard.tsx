import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, MessageSquareText } from 'lucide-react';
import { updateStop } from '../../api/tours.js';
import { queryKeys } from '../../api/query-keys.js';
import type { StopDTO, TourDTO } from '../../api/types.js';
import { formatHHmm, formatTime } from '../../lib/format.js';
import { cn } from '../../lib/cn.js';
import { Button } from '../ui/button.js';
import { CodeReveal } from '../property/CodeReveal.js';
import { NavigateButton } from './NavigateButton.js';
import { ShowingRequestSheet } from './ShowingRequestSheet.js';

export function StopCard({ tour, stop, index }: { tour: TourDTO; stop: StopDTO; index: number }) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [showRequestSheet, setShowRequestSheet] = useState(false);
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: (status: 'done' | 'skipped' | 'pending') => updateStop(tour.id, stop.id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tour(tour.id) });
      queryClient.invalidateQueries({ queryKey: ['agenda'] });
    },
  });

  const hasListingAgentContact = Boolean(stop.property.listingAgent?.phone || stop.property.listingAgent?.email);

  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] border bg-white p-4',
        stop.status === 'done' && 'border-emerald/40 bg-emerald/5',
        stop.status === 'skipped' && 'border-slate-200 bg-slate-50 opacity-70',
        stop.status === 'pending' && 'border-slate-200',
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white',
            stop.status === 'done' ? 'bg-emerald' : stop.status === 'skipped' ? 'bg-slate-400' : 'bg-route',
          )}
        >
          {index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-medium text-text">{stop.property.label || stop.property.formattedAddress}</p>
          </div>
          {stop.property.label && <p className="truncate text-sm text-text-secondary">{stop.property.formattedAddress}</p>}
          {stop.window && (
            <p className="text-sm text-text-secondary">
              Available {formatHHmm(stop.window.from)}–{formatHHmm(stop.window.to)}
            </p>
          )}
          {stop.plannedArrivalAt && stop.plannedStartAt && stop.plannedEndAt && (
            <p className="tabular-nums mt-1 text-sm text-text">
              Arrive {formatTime(stop.plannedArrivalAt, tour.timezone)} · Show {formatTime(stop.plannedStartAt, tour.timezone)}
              –{formatTime(stop.plannedEndAt, tour.timezone)}
              {stop.waitMinutes > 0 && <span className="ml-2 text-amber">Wait {stop.waitMinutes} min</span>}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <NavigateButton lat={stop.property.lat} lng={stop.property.lng} />
        <CodeReveal label="Lockbox" code={stop.property.lockboxCode} />
        <CodeReveal label="Gate" code={stop.property.gateCode} />
        {stop.property.showingInstructions && (
          <Button variant="ghost" size="sm" onClick={() => setShowInstructions((s) => !s)} className="gap-1">
            Instructions <ChevronDown size={14} className={cn('transition-transform', showInstructions && 'rotate-180')} />
          </Button>
        )}
        {hasListingAgentContact && (
          <Button variant="ghost" size="sm" onClick={() => setShowRequestSheet(true)} className="gap-1">
            <MessageSquareText size={14} />
            {stop.showingRequest.status === 'not_requested' ? 'Request showing' : stop.showingRequest.status}
          </Button>
        )}
      </div>

      {showInstructions && stop.property.showingInstructions && (
        <p className="mt-2 rounded-md bg-slate-50 p-3 text-sm text-text">{stop.property.showingInstructions}</p>
      )}

      <div className="mt-3 flex gap-2">
        {stop.status === 'pending' ? (
          <>
            <Button size="sm" onClick={() => statusMutation.mutate('done')} disabled={statusMutation.isPending}>
              Done
            </Button>
            <Button size="sm" variant="secondary" onClick={() => statusMutation.mutate('skipped')} disabled={statusMutation.isPending}>
              Skip
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => statusMutation.mutate('pending')} disabled={statusMutation.isPending}>
            Undo
          </Button>
        )}
      </div>

      {hasListingAgentContact && (
        <ShowingRequestSheet tour={tour} stop={stop} open={showRequestSheet} onOpenChange={setShowRequestSheet} />
      )}
    </div>
  );
}
