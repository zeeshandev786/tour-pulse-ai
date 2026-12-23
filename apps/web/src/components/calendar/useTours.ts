import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listTours } from '../../api/tours.js';
import { queryKeys } from '../../api/query-keys.js';
import type { TourSummaryDTO } from '../../api/types.js';

/** Tours in [from, to] grouped by localDate. limit 100 = API max. */
export function useToursByDate(from: string, to: string) {
  const query = useQuery({
    queryKey: queryKeys.tours({ from, to }),
    queryFn: () => listTours({ from, to, limit: 100 }),
    placeholderData: keepPreviousData,
  });
  const byDate = useMemo(() => {
    const map = new Map<string, TourSummaryDTO[]>();
    for (const t of query.data?.items ?? []) map.set(t.localDate, [...(map.get(t.localDate) ?? []), t]);
    for (const list of map.values()) list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return map;
  }, [query.data]);
  return { ...query, byDate };
}
