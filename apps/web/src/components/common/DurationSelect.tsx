import { cn } from '../../lib/cn.js';

export function DurationSelect({
  value,
  onChange,
  options,
  className,
}: {
  value: number;
  onChange: (minutes: number) => void;
  options: number[];
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cn(
        'h-11 rounded-[var(--radius-field)] border border-slate-300 bg-white px-3 text-[15px] text-text focus-visible:border-route focus-visible:outline-none',
        className,
      )}
    >
      {options.map((minutes) => (
        <option key={minutes} value={minutes}>
          {minutes} min
        </option>
      ))}
    </select>
  );
}
