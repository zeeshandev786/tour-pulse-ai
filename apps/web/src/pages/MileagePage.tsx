import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { DateTime } from 'luxon';
import { getMileageReport, downloadMileageCsv } from '../api/mileage.js';
import { useAuth } from '../auth/AuthProvider.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Card } from '../components/ui/card.js';
import { formatCurrency, formatDateLabel } from '../lib/format.js';

const PRESETS = ['This month', 'Last month', 'This year'] as const;

function rangeFor(preset: (typeof PRESETS)[number]) {
  const now = DateTime.now();
  if (preset === 'This month') return { from: now.startOf('month'), to: now.endOf('month') };
  if (preset === 'Last month') {
    const lastMonth = now.minus({ months: 1 });
    return { from: lastMonth.startOf('month'), to: lastMonth.endOf('month') };
  }
  return { from: now.startOf('year'), to: now.endOf('year') };
}

function presetDates(preset: (typeof PRESETS)[number]) {
  const r = rangeFor(preset);
  return { from: r.from.toISODate()!, to: r.to.toISODate()! };
}

export function MileagePage() {
  const { user } = useAuth();
  const [exportError, setExportError] = useState<string | null>(null);
  const [{ from, to }, setRange] = useState(() => presetDates('This year'));
  const [search, setSearch] = useState('');
  const [client, setClient] = useState('');
  const [adjustedOnly, setAdjustedOnly] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data } = useQuery({ queryKey: ['mileage', from, to], queryFn: () => getMileageReport(from, to) });

  const clients = useMemo(
    () => [...new Set((data?.rows ?? []).map((r) => r.clientName).filter((c): c is string => Boolean(c)))].sort(),
    [data],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.rows ?? []).filter(
      (r) =>
        (!client || r.clientName === client) &&
        (!adjustedOnly || r.overrideMiles != null) &&
        (!q || [r.title, r.clientName ?? '', r.startAddress, ...r.stopAddresses].some((t) => t.toLowerCase().includes(q))),
    );
  }, [data, search, client, adjustedOnly]);
  // Only rows currently visible can be exported, so a changed filter never exports hidden rows.
  const chosen = filtered.filter((r) => selected.has(r.tourId));
  const allChosen = filtered.length > 0 && chosen.length === filtered.length;
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((r) => (allChosen ? next.delete(r.tourId) : next.add(r.tourId)));
      return next;
    });
  const totalMiles = filtered.reduce((sum, r) => sum + r.effectiveMiles, 0);

  return (
    <div>
      <PageHeader
        title="Mileage log"
        actions={
          <Button
            size="sm"
            variant="secondary"
            disabled={chosen.length === 0}
            onClick={() => {
              setExportError(null);
              downloadMileageCsv(from, to, chosen.map((r) => r.tourId)).catch((err: Error) => setExportError(err.message));
            }}
          >
            Export CSV{chosen.length > 0 && ` (${chosen.length})`}
          </Button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {exportError && <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-danger">{exportError}</p>}
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const d = presetDates(p);
            return (
              <button
                key={p}
                onClick={() => setRange(d)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${d.from === from && d.to === to ? 'bg-route text-white' : 'bg-slate-100 text-text-secondary'}`}
              >
                {p}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Input type="date" aria-label="From" value={from} max={to} onChange={(e) => e.target.value && setRange({ from: e.target.value, to })} />
          <Input type="date" aria-label="To" value={to} min={from} onChange={(e) => e.target.value && setRange({ from, to: e.target.value })} />
        </div>
        <Input type="search" placeholder="Search tour, client or address" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="flex items-center gap-3">
          <select
            aria-label="Client"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-[var(--radius-field)] border border-slate-300 bg-white px-3 text-[15px] text-text"
          >
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            <input type="checkbox" checked={adjustedOnly} onChange={(e) => setAdjustedOnly(e.target.checked)} />
            Adjusted only
          </label>
        </div>

        {!user?.preferences.mileageRateCents && (
          <p className="text-sm text-text-secondary">
            Set a rate per mile in{' '}
            <Link to="/settings" className="text-route underline">
              Settings
            </Link>{' '}
            to see an estimated deduction.
          </p>
        )}

        {data && data.rows.length === 0 && <EmptyState message="No completed tours in this range." />}
        {data && data.rows.length > 0 && filtered.length === 0 && <EmptyState message="No tours match the filters." />}

        {filtered.length > 0 && (
          <label className="flex items-center gap-2 text-sm font-medium text-text">
            <input type="checkbox" checked={allChosen} onChange={toggleAll} />
            Select all{filtered.length < (data?.rows.length ?? 0) && ' filtered'} ({filtered.length})
          </label>
        )}

        <div className="space-y-2">
          {filtered.map((row) => (
            <Card key={row.tourId} className="flex items-center gap-3">
              <input
                type="checkbox"
                aria-label={`Select ${row.title}`}
                checked={selected.has(row.tourId)}
                onChange={() => toggle(row.tourId)}
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-text">{row.title}</p>
                <p className="text-sm text-text-secondary">{formatDateLabel(row.localDate)}</p>
              </div>
              <div className="text-right">
                <p className="tabular-nums text-text">
                  {row.effectiveMiles} mi{row.overrideMiles != null && <span className="ml-1 text-xs text-amber">adjusted</span>}
                </p>
                {row.estimatedDeductionCents != null && (
                  <p className="tabular-nums text-sm text-text-secondary">{formatCurrency(row.estimatedDeductionCents)}</p>
                )}
              </div>
            </Card>
          ))}
        </div>

        {filtered.length > 0 && (
          <Card className="flex items-center justify-between font-medium">
            <span>Total ({filtered.length} tours)</span>
            <span className="tabular-nums">
              {Math.round(totalMiles * 10) / 10} mi
              {data?.rateCents != null && <> · {formatCurrency(Math.round(totalMiles * data.rateCents))}</>}
            </span>
          </Card>
        )}
      </div>
    </div>
  );
}
