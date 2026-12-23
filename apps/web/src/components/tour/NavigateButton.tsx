import { Navigation } from 'lucide-react';
import { navigateToUrl } from '@tourpulse/shared';
import { Button } from '../ui/button.js';

export function NavigateButton({ lat, lng, placeId }: { lat: number; lng: number; placeId?: string | null }) {
  const url = navigateToUrl('google', { lat, lng, placeId });

  return (
    <Button variant="secondary" size="sm" asChild>
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
        <Navigation size={16} />
        Navigate
      </a>
    </Button>
  );
}
