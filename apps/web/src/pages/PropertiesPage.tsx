import { Fragment, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { listProperties, listPropertyCities, type PropertyListParams } from '../api/properties.js';
import { queryKeys } from '../api/query-keys.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';

const LIMIT = 20;
const selectClass =
  'h-9 rounded-[var(--radius-field)] border border-slate-200 bg-white px-2 text-sm text-text';

export function PropertiesPage() {
  const [filters, setFilters] = useState<PropertyListParams>({ sort: 'updated' });
  const [page, setPage] = useState(1);
  // Any filter change goes back to page 1.
  const change = (patch: PropertyListParams) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const params = { ...filters, page, limit: LIMIT };
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.properties(params),
    queryFn: () => listProperties(params),
    placeholderData: keepPreviousData,
  });
  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.propertyCities,
    queryFn: listPropertyCities,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <div>
      <PageHeader
        title="Properties"
        actions={
          <Button size="sm" asChild>
            <Link to="/properties/new">Add property</Link>
          </Button>
        }
      />

      <div className="mx-auto max-w-2xl px-4 py-4">
        <div className="mb-2 flex items-center gap-3">
          <Input
            value={filters.q ?? ''}
            onChange={(e) => change({ q: e.target.value })}
            placeholder="Search properties…"
          />
          <label className="flex shrink-0 items-center gap-1.5 text-sm text-text-secondary">
            <input
              type="checkbox"
              checked={!!filters.includeArchived}
              onChange={(e) => change({ includeArchived: e.target.checked })}
            />
            Show archived
          </label>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-text-secondary">
          <select
            className={selectClass}
            aria-label="Sort"
            value={filters.sort}
            onChange={(e) => change({ sort: e.target.value as PropertyListParams['sort'] })}
          >
            <option value="updated">Recently updated</option>
            <option value="address">Address A–Z</option>
            <option value="city">City A–Z</option>
          </select>
          <select
            className={selectClass}
            aria-label="City"
            value={filters.city ?? ''}
            onChange={(e) => change({ city: e.target.value })}
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={!!filters.hasLockbox}
              onChange={(e) => change({ hasLockbox: e.target.checked })}
            />
            Lockbox
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={!!filters.hasGate}
              onChange={(e) => change({ hasGate: e.target.checked })}
            />
            Gate
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={filters.groupBy === 'city'}
              onChange={(e) => change({ groupBy: e.target.checked ? 'city' : undefined })}
            />
            Group by city
          </label>
        </div>

        {isLoading && <p className="text-text-secondary">Loading…</p>}
        {!isLoading && data?.items.length === 0 && <EmptyState message="No properties yet" />}

        <div className="space-y-2">
          {data?.items.map((p, i) => (
            <Fragment key={p.id}>
              {filters.groupBy &&
                (i === 0 || data.items[i - 1]!.location.city !== p.location.city) && (
                  <h2 className="pt-2 text-sm font-semibold text-text-secondary">
                    {p.location.city ?? 'No city'}
                  </h2>
                )}
              <Link to={`/properties/${p.id}`}>
                <Card className={p.archived ? 'opacity-60' : undefined}>
                  <p className="font-medium text-text">{p.label || p.location.formattedAddress}</p>
                  {p.label && (
                    <p className="text-sm text-text-secondary">{p.location.formattedAddress}</p>
                  )}
                  <div className="mt-1 flex gap-3 text-xs text-text-secondary">
                    {p.hasLockbox && <span>Lockbox</span>}
                    {p.hasGate && <span>Gate</span>}
                    {p.listingAgent?.name && <span>{p.listingAgent.name}</span>}
                  </div>
                </Card>
              </Link>
            </Fragment>
          ))}
        </div>

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm text-text-secondary">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {pages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
