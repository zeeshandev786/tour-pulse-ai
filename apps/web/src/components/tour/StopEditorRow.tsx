import { X } from 'lucide-react';
import { DurationSelect } from '../common/DurationSelect.js';
import { TimeWindowInput, type TimeWindowValue } from '../common/TimeWindowInput.js';
import { Button } from '../ui/button.js';

export type StopDraft = {
  propertyId: string;
  address: string;
  durationMinutes: number;
  window: TimeWindowValue;
};

export function StopEditorRow({
  stop,
  onChange,
  onRemove,
}: {
  stop: StopDraft;
  onChange: (next: StopDraft) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-text">{stop.address}</p>
      <div className="flex flex-wrap items-center gap-2">
        <DurationSelect
          value={stop.durationMinutes}
          onChange={(durationMinutes) => onChange({ ...stop, durationMinutes })}
          options={[15, 20, 30, 45, 60, 90]}
        />
        <TimeWindowInput value={stop.window} onChange={(window) => onChange({ ...stop, window })} />
        <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
          <X size={16} />
        </Button>
      </div>
    </div>
  );
}
