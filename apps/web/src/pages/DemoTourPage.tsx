import { useState } from 'react';
import { useNavigate } from 'react-router';
import { buildDemoInput, buildSchedule, optimize, orderByEntry, computeMetrics } from '@tourpulse/shared';
import { markDemoViewed } from '../api/me.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';

const { input, stops, start } = buildDemoInput();
const entryOrder = orderByEntry(input.stops);
const entrySchedule = buildSchedule(input, entryOrder);
const optimizedResult = optimize(input);
const metrics = computeMetrics(input, optimizedResult);

const allPoints = [start, ...stops];
const lats = allPoints.map((p) => p.lat);
const lngs = allPoints.map((p) => p.lng);
const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
const [minLng, maxLng] = [Math.min(...lngs), Math.max(...lngs)];
const PAD = 30;
const SIZE = 320;

function project(lat: number, lng: number) {
  const x = PAD + ((lng - minLng) / (maxLng - minLng)) * (SIZE - 2 * PAD);
  const y = PAD + ((maxLat - lat) / (maxLat - minLat)) * (SIZE - 2 * PAD);
  return { x, y };
}

function MiniMap({ order }: { order: string[] }) {
  const byId = new Map(stops.map((s) => [s.id, s]));
  const points = [project(start.lat, start.lng), ...order.map((id) => project(byId.get(id)!.lat, byId.get(id)!.lng))];
  const path = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full rounded-[var(--radius-card)] bg-slate-50">
      <polyline points={path} fill="none" stroke="var(--color-route)" strokeWidth={2} strokeDasharray="6 4" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={12} fill={i === 0 ? 'var(--color-navy)' : 'var(--color-route)'} />
          <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fill="white" fontWeight={600}>
            {i === 0 ? '•' : i}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function DemoTourPage() {
  const navigate = useNavigate();
  const [optimized, setOptimized] = useState(false);

  const order = optimized ? optimizedResult.order : entryOrder;
  const driveMinutes = optimized ? Math.round(optimizedResult.driveSec / 60) : Math.round(entrySchedule.driveSec / 60);
  const savedMinutes = Math.round(metrics.savedDriveSeconds / 60);

  async function finish(path: string) {
    await markDemoViewed().catch(() => {});
    navigate(path);
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold text-navy">See it in action</h1>
      <p className="mb-6 text-text-secondary">
        {optimized ? "Here's the optimal order for today's showings." : "Here's how you'd normally drive these four showings."}
      </p>

      <Card>
        <MiniMap order={order} />
        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="tabular-nums text-2xl font-semibold text-navy">{driveMinutes} min</div>
            <div className="text-sm text-text-secondary">driving time</div>
          </div>
          {optimized && (
            <div className="rounded-full bg-emerald px-3 py-1.5 text-sm font-semibold text-white">You&apos;d save {savedMinutes} min</div>
          )}
        </div>
      </Card>

      {!optimized ? (
        <Button className="mt-6 w-full" onClick={() => setOptimized(true)}>
          Optimize route
        </Button>
      ) : (
        <div className="mt-6 space-y-3">
          <Button className="w-full" onClick={() => finish('/tours/new')}>
            Create my first tour
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => finish('/today')}>
            Skip for now
          </Button>
        </div>
      )}
    </div>
  );
}
