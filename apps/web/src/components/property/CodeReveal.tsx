import { useEffect, useState } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const AUTO_HIDE_MS = 30_000;

export function CodeReveal({ label, code }: { label: string; code: string | null | undefined }) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => setRevealed(false), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  if (!code) return null;

  return (
    <div className="flex h-11 w-52 items-center gap-2 rounded-[var(--radius-field)] border border-slate-200 bg-white px-3 text-sm font-medium text-text">
      <span className="tabular-nums min-w-0 flex-1 truncate">
        {label} {revealed ? code : '••••'}
      </span>
      <button
        type="button"
        aria-label={`Copy ${label} code`}
        onClick={() => navigator.clipboard.writeText(code).catch(() => {})}
        className={cn('text-route', !revealed && 'invisible')}
        tabIndex={revealed ? 0 : -1}
      >
        <Copy size={16} />
      </button>
      <button
        type="button"
        aria-label={revealed ? `Hide ${label} code` : `Show ${label} code`}
        onClick={() => setRevealed((r) => !r)}
        className="text-text-secondary"
      >
        {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
