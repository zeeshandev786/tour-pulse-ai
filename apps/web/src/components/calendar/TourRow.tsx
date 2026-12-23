import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { optimizeTour } from '../../api/tours.js';
import { queryKeys } from '../../api/query-keys.js';
import type { TourSummaryDTO } from '../../api/types.js';
import { SavedBadge } from '../tour/SavedBadge.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import { formatHHmm } from '../../lib/format.js';
import { cn } from '../../lib/cn.js';
import { STATUS_DOT, STATUS_STYLE } from './status.js';

export function TourRow({ tour }: { tour: TourSummaryDTO }) {
  const queryClient = useQueryClient();
  const optimize = useMutation({
    mutationFn: optimizeTour,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tours'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.tour(tour.id) });
      queryClient.invalidateQueries({ queryKey: ['agenda'] });
    },
  });
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={cn('h-10 w-1 shrink-0 rounded-full', STATUS_DOT[tour.status])} />
      <Link to={`/tours/${tour.id}`} className="min-w-0 flex-1">
        <p className="truncate font-medium text-text">{tour.title}</p>
        <p className="tabular-nums text-sm text-text-secondary">
          {formatHHmm(tour.startTime)} · {tour.stopsCount} stops
          {tour.firstAddress && <span className="hidden sm:inline"> · {tour.firstAddress}</span>}
        </p>
      </Link>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {tour.savedDriveMinutes != null && <SavedBadge minutes={tour.savedDriveMinutes} />}
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', tour.needsRecompute ? 'bg-amber/10 text-amber' : STATUS_STYLE[tour.status])}>
          {tour.needsRecompute ? 'Needs update' : tour.status.replace('_', ' ')}
        </span>
        {tour.needsRecompute && (
          <Button size="sm" variant="secondary" onClick={() => optimize.mutate(tour.id)} disabled={optimize.isPending}>
            Re-optimize
          </Button>
        )}
      </div>
    </Card>
  );
}
