import { Share, SquarePlus } from 'lucide-react';

const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

export function InstallHelpPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-10 text-center">
      <h1 className="mb-4 text-2xl font-semibold text-navy">Install TourPulse</h1>
      {isIOS ? (
        <div className="space-y-4 text-left">
          <p className="flex items-center gap-3 text-text">
            <Share size={20} className="shrink-0 text-route" /> 1. Tap the Share button in Safari.
          </p>
          <p className="flex items-center gap-3 text-text">
            <SquarePlus size={20} className="shrink-0 text-route" /> 2. Tap &quot;Add to Home Screen&quot;.
          </p>
        </div>
      ) : (
        <p className="text-text-secondary">
          Open the menu in your browser and choose &quot;Install app&quot; or &quot;Add to Home screen&quot;.
        </p>
      )}
    </div>
  );
}
