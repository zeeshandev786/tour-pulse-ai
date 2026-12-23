import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../ui/button.js';

export function UpdateToast() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3 rounded-[var(--radius-card)] bg-navy px-4 py-3 text-white shadow-lg md:left-auto md:right-4 md:w-80">
      <span className="text-sm">A new version is available</span>
      <Button size="sm" variant="secondary" onClick={() => updateServiceWorker(true)}>
        Reload
      </Button>
    </div>
  );
}
