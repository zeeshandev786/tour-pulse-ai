import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DateTime } from 'luxon';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getStatsInsights, getStatsSummary } from '../api/stats.js';
import type { StatsInsightsDTO, StatsTotalsDTO } from '../api/types.js';
import { PageHeader } from '../components/common/PageHeader.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { Card } from '../components/ui/card.js';
import { cn } from '../lib/cn.js';
import { formatDateLabel, formatMinutes } from '../lib/format.js';

const PERIODS = ['week', 'month', 'year', 'all'] as const;
type Period = (typeof PERIODS)[number];
const PREVIOUS_LABEL: Record<Period, string> = { week: 'last week', month: 'last month', year: 'last year', all: '' };

const METRICS = {
  miles: { label: 'Miles', unit: 'mi', color: 'var(--color-route)' },
  tours: { label: 'Tours', unit: '', color: 'var(--color-emerald)' },
  savedMinutes: { label: 'Time saved', unit: 'min', color: 'var(--color-amber)' },
  driveMinutes: { label: 'Drive time', unit: 'min', color: 'var(--color-navy)' },
} as const;
type Metric = keyof typeof METRICS;

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** ▲ 12% vs last month. `good: 'up'` colors growth green; neutral metrics (miles) stay grey. */
function Delta({ current, previous, label, good }: { current: number; previous: number | undefined; label: string; good: 'up' | 'neutral' }) {
  if (previous === undefined) return null;
  const pct = previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
  const dir = current === previous ? 0 : current > previous ? 1 : -1;
  const Icon = dir > 0 ? ArrowUp : dir < 0 ? ArrowDown : Minus;
  const color = good === 'up' && dir > 0 ? 'text-emerald' : good === 'up' && dir < 0 ? 'text-danger' : 'text-text-secondary';
  return (
    <p className={cn('mt-1 flex items-center gap-1 text-xs', color)}>
      <Icon size={12} />
      {pct === null ? (dir === 0 ? 'no change' : 'new') : `${Math.abs(pct)}%`} <span className="text-text-secondary">vs {label}</span>
    </p>
  );
}

function Kpi({ title, value, current, previous, label, good = 'up' }: { title: string; value: string; current: number; previous?: number; label: string; good?: 'up' | 'neutral' }) {
  return (
    <Card className="p-4">
      <p className="tabular-nums text-3xl font-extrabold text-emerald">{value}</p>
      <p className="text-sm text-text-secondary">{title}</p>
      <Delta current={current} previous={previous} label={label} good={good} />
    </Card>
  );
}

function tickLabel(key: string, granularity: StatsInsightsDTO['granularity']): string {
  return granularity === 'day' ? DateTime.fromISO(key).toFormat('d MMM') : DateTime.fromISO(`${key}-01`).toFormat("LLL ''yy");
}

function per(total: number, n: number): number {
  return n === 0 ? 0 : Math.round((total / n) * 10) / 10;
}

export function StatsPage() {
  const [period, setPeriod] = useState<Period>('month');
  const [metric, setMetric] = useState<Metric>('miles');

  const { data: summary } = useQuery({ queryKey: ['stats', period], queryFn: () => getStatsSummary(period) });
  const { data: insights } = useQuery({ queryKey: ['stats-insights', period], queryFn: () => getStatsInsights(period) });

  const prev: StatsTotalsDTO | undefined = summary?.previous ?? undefined;
  const label = PREVIOUS_LABEL[period];
  const busiest = insights ? Math.max(...insights.byWeekday.map((w) => w.tours)) : 0;
  const showingsTotal = insights ? insights.showings.done + insights.showings.skipped : 0;

  return (
    <div>
      <PageHeader title="Stats" />
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-4">
        <div className="flex gap-1 rounded-full bg-slate-100 p-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn('flex-1 rounded-full py-1.5 text-sm font-medium capitalize', period === p ? 'bg-white text-navy shadow-sm' : 'text-text-secondary')}
            >
              {p === 'all' ? 'All time' : p}
            </button>
          ))}
        </div>

        {summary && summary.toursCount === 0 && !prev?.toursCount ? (
          <EmptyState message="Complete your first tour to see how much time you save." />
        ) : (
          summary && (
            <>
              <Card className="bg-navy text-white">
                <p className="text-sm text-white/70">Time saved on the road</p>
                <p className="tabular-nums text-4xl font-semibold">{formatMinutes(summary.savedDriveMinutes)}</p>
                <p className="mt-1 text-sm text-white/70">
                  {summary.milesSaved} miles saved · {formatMinutes(summary.driveMinutes)} driving
                  {prev && (
                    <>
                      {' '}
                      · {summary.savedDriveMinutes >= prev.savedDriveMinutes ? '▲' : '▼'} {formatMinutes(Math.abs(summary.savedDriveMinutes - prev.savedDriveMinutes))} vs {label}
                    </>
                  )}
                </p>
              </Card>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Kpi title="Tours" value={String(summary.toursCount)} current={summary.toursCount} previous={prev?.toursCount} label={label} />
                <Kpi title="Showings" value={String(summary.showingsCount)} current={summary.showingsCount} previous={prev?.showingsCount} label={label} />
                <Kpi title="Miles driven" value={String(summary.milesDriven)} current={summary.milesDriven} previous={prev?.milesDriven} label={label} good="neutral" />
                <Kpi title="Miles saved" value={String(summary.milesSaved)} current={summary.milesSaved} previous={prev?.milesSaved} label={label} />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  ['Miles / tour', per(summary.milesDriven, summary.toursCount)],
                  ['Showings / tour', per(summary.showingsCount, summary.toursCount)],
                  ['Min saved / tour', per(summary.savedDriveMinutes, summary.toursCount)],
                ].map(([title, v]) => (
                  <Card key={title} className="p-3">
                    <p className="tabular-nums text-xl font-semibold text-navy">{v}</p>
                    <p className="text-xs text-text-secondary">{title}</p>
                  </Card>
                ))}
              </div>
            </>
          )
        )}

        {insights && insights.series.some((b) => b.tours > 0) && (
          <>
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-navy">Travel over time</p>
                <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                  {(Object.keys(METRICS) as Metric[]).map((m) => (
                    <button key={m} onClick={() => setMetric(m)} className={cn('rounded-md px-2.5 py-1 font-medium', m === metric ? 'bg-white text-navy shadow-sm' : 'text-text-secondary')}>
                      {METRICS[m].label}
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={insights.series}>
                  <XAxis dataKey="key" tick={{ fontSize: 11 }} tickFormatter={(k: string) => tickLabel(k, insights.granularity)} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis width={32} tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip labelFormatter={(k: string) => tickLabel(k, insights.granularity)} formatter={(v: number) => [`${v} ${METRICS[metric].unit}`.trim(), METRICS[metric].label]} />
                  <Bar dataKey={metric} fill={METRICS[metric].color} radius={3} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <p className="mb-3 text-sm font-medium text-navy">Busiest weekdays (tours)</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={insights.byWeekday.map((w) => ({ ...w, name: WEEKDAYS[w.weekday - 1] }))}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number, _n, item) => [`${v} tours · ${item.payload.miles} mi`, '']} />
                    <Bar dataKey="tours" radius={3}>
                      {insights.byWeekday.map((w) => (
                        <Cell key={w.weekday} fill={w.tours === busiest && busiest > 0 ? 'var(--color-emerald)' : 'var(--color-route)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="space-y-4">
                <div>
                  <p className="mb-2 text-sm font-medium text-navy">Showings completed</p>
                  <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="bg-emerald" style={{ width: `${showingsTotal ? (insights.showings.done / showingsTotal) * 100 : 0}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    {insights.showings.done} done · {insights.showings.skipped} skipped
                    {showingsTotal > 0 && ` · ${Math.round((insights.showings.done / showingsTotal) * 100)}% completion`}
                  </p>
                </div>
                {insights.longestTour && (
                  <div>
                    <p className="text-sm font-medium text-navy">Longest tour</p>
                    <p className="text-sm text-text">
                      {insights.longestTour.title} · <span className="tabular-nums">{insights.longestTour.miles} mi</span>
                    </p>
                    <p className="text-xs text-text-secondary">{formatDateLabel(insights.longestTour.localDate)}</p>
                  </div>
                )}
              </Card>
            </div>

            {insights.topProperties.length > 0 && (
              <Card>
                <p className="mb-2 text-sm font-medium text-navy">Most visited properties</p>
                <ol className="space-y-2">
                  {insights.topProperties.map((p, i) => (
                    <li key={p.address} className="flex items-center gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-navy">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{p.label ?? p.address}</span>
                      <span className="tabular-nums text-text-secondary">{p.visits} visits</span>
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
