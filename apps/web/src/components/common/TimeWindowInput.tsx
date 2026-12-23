import { Input } from '../ui/input.js';

export type TimeWindowValue = { from: string; to: string } | null;

export function TimeWindowInput({ value, onChange }: { value: TimeWindowValue; onChange: (value: TimeWindowValue) => void }) {
  const hasWindow = value !== null;

  return (
    <div className="flex items-center gap-2">
      <label className="flex items-center gap-1.5 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={hasWindow}
          onChange={(e) => onChange(e.target.checked ? { from: '09:00', to: '17:00' } : null)}
        />
        Available window
      </label>
      {hasWindow ? (
        <div className="flex items-center gap-1.5">
          <Input
            type="time"
            className="h-9 w-28"
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
          />
          <span className="text-text-secondary">–</span>
          <Input type="time" className="h-9 w-28" value={value.to} onChange={(e) => onChange({ ...value, to: e.target.value })} />
        </div>
      ) : (
        <span className="text-sm text-text-secondary">Any time</span>
      )}
    </div>
  );
}
