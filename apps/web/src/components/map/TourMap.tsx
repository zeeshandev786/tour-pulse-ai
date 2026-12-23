import { useEffect, useRef } from 'react';
import { loadGoogleMaps } from './loader.js';
import type { TourDTO } from '../../api/types.js';

const STATUS_COLOR: Record<string, string> = { pending: '#1D5FA8', done: '#0E9F6E', skipped: '#9CA3AF' };

export function TourMap({ tour }: { tour: TourDTO }) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const markers: google.maps.marker.AdvancedMarkerElement[] = [];
    let polyline: google.maps.Polyline | null = null;

    (async () => {
      const { Map, AdvancedMarkerElement, PinElement, encoding, config } = await loadGoogleMaps();
      if (cancelled || !mapRef.current) return;

      const map = new Map(mapRef.current, {
        mapId: config.mapsMapId,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: 'greedy',
      });

      const bounds = new google.maps.LatLngBounds();
      const startPos = { lat: tour.startLocation.lat, lng: tour.startLocation.lng };
      bounds.extend(startPos);

      const startPin = new PinElement({ background: '#0E2A47', glyphColor: '#fff', borderColor: '#0E2A47' });
      markers.push(new AdvancedMarkerElement({ map, position: startPos, content: startPin.element, title: 'Start' }));

      tour.stops.forEach((stop, i) => {
        const pos = { lat: stop.property.lat, lng: stop.property.lng };
        bounds.extend(pos);
        const color = STATUS_COLOR[stop.status] ?? STATUS_COLOR.pending!;
        const pin = new PinElement({ background: color, glyphColor: '#fff', borderColor: color, glyph: String(i + 1) });
        markers.push(new AdvancedMarkerElement({ map, position: pos, content: pin.element, title: stop.property.formattedAddress }));
      });

      if (tour.polyline) {
        polyline = new google.maps.Polyline({
          path: encoding.decodePath(tour.polyline),
          map,
          strokeColor: '#1D5FA8',
          strokeWeight: 3,
        });
      } else {
        const path = [
          startPos,
          ...tour.stops.map((s) => ({ lat: s.property.lat, lng: s.property.lng })),
          ...(tour.returnToStart ? [startPos] : []),
        ];
        polyline = new google.maps.Polyline({
          path,
          map,
          strokeColor: '#1D5FA8',
          strokeOpacity: 0,
          icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '12px' }],
        });
      }

      if (!bounds.isEmpty()) map.fitBounds(bounds, 48);
    })();

    return () => {
      cancelled = true;
      for (const marker of markers) marker.map = null;
      polyline?.setMap(null);
    };
  }, [tour.id, tour.polyline, tour.startLocation.lat, tour.startLocation.lng, tour.returnToStart, tour.stops]);

  return <div ref={mapRef} className="h-full w-full" />;
}
