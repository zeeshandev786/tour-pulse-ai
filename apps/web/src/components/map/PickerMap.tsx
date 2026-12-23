import { useEffect, useRef } from 'react';
import { loadGoogleMaps } from './loader.js';

export type PickedPlace = { placeId: string; address: string };

/** Shows the chosen place; click the map or drag the pin to pick another one (reverse-geocoded). */
export function PickerMap({ placeId, onPick }: { placeId?: string; onPick: (p: PickedPlace) => void }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ show: (r: google.maps.GeocoderResult) => void; geocoder: google.maps.Geocoder } | null>(null);
  const fromMap = useRef<string | null>(null); // placeId we picked ourselves — no need to re-center on it
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { Map, AdvancedMarkerElement, config } = await loadGoogleMaps();
      const { Geocoder } = (await google.maps.importLibrary('geocoding')) as google.maps.GeocodingLibrary;
      if (cancelled || !mapRef.current) return;
      const map = new Map(mapRef.current, {
        mapId: config.mapsMapId,
        center: { lat: 39.8, lng: -98.6 },
        zoom: 4,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: 'greedy',
      });
      const marker = new AdvancedMarkerElement({ map, gmpDraggable: true });
      const geocoder = new Geocoder();

      const pick = async (location: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined) => {
        if (!location) return;
        const { results } = await geocoder.geocode({ location });
        const r = results[0];
        if (!r) return;
        fromMap.current = r.place_id;
        marker.position = r.geometry.location;
        onPickRef.current({ placeId: r.place_id, address: r.formatted_address });
      };
      map.addListener('click', (e: google.maps.MapMouseEvent) => pick(e.latLng));
      marker.addListener('dragend', () => pick(marker.position as google.maps.LatLngLiteral));

      api.current = {
        geocoder,
        show: (r) => {
          marker.position = r.geometry.location;
          map.setCenter(r.geometry.location);
          map.setZoom(17);
        },
      };
    })().catch(() => {}); // map is optional: autocomplete keeps working without it
    return () => {
      cancelled = true;
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (!placeId || placeId === fromMap.current) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      if (!api.current) return; // map still loading
      window.clearInterval(timer);
      const { results } = await api.current.geocoder.geocode({ placeId });
      if (!cancelled && results[0]) api.current?.show(results[0]);
    }, 100);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [placeId]);

  return <div ref={mapRef} className="mt-3 h-56 w-full rounded-[var(--radius-card)] bg-slate-100" />;
}
