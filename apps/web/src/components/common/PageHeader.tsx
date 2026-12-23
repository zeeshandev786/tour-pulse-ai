import type { ReactNode } from 'react';

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 md:px-6">
      <h1 className="text-xl font-semibold text-navy">{title}</h1>
      {actions}
    </div>
  );
}
