export const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600',
  scheduled: 'bg-route/10 text-route',
  in_progress: 'border border-emerald text-emerald',
  completed: 'bg-emerald text-white',
  cancelled: 'bg-slate-100 text-slate-400 line-through',
};

export const STATUS_DOT: Record<string, string> = {
  draft: 'bg-slate-400',
  scheduled: 'bg-route',
  in_progress: 'bg-amber',
  completed: 'bg-emerald',
  cancelled: 'bg-slate-300',
};
