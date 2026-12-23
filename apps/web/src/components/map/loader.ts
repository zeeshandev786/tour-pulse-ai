import { Loader } from '@googlemaps/js-api-loader';
import { getConfig } from '../../api/geo.js';
import type { PublicConfigDTO } from '../../api/types.js';

let loaded: Promise<{
  Map: typeof google.maps.Map;
  AdvancedMarkerElement: typeof google.maps.marker.AdvancedMarkerElement;
  PinElement: typeof google.maps.marker.PinElement;
  encoding: typeof google.maps.geometry.encoding;
  config: PublicConfigDTO;
}> | null = null;

/** Loads the Maps JS API once, lazily — only called from screens that actually render a map. */
export function loadGoogleMaps() {
  loaded ??= (async () => {
    const config = await getConfig();
    const loader = new Loader({ apiKey: config.mapsBrowserKey, version: 'weekly' });
    const [{ Map }, { AdvancedMarkerElement, PinElement }, { encoding }] = await Promise.all([
      loader.importLibrary('maps'),
      loader.importLibrary('marker'),
      loader.importLibrary('geometry'),
    ]);
    return { Map, AdvancedMarkerElement, PinElement, encoding, config };
  })();
  return loaded;
}
