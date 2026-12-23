export function SavedBadge({ minutes }: { minutes: number }) {
  if (minutes <= 0) return null;
  return <span className="tabular-nums rounded-full bg-emerald px-2.5 py-1 text-xs font-semibold text-white">Saved {minutes} min</span>;
}
