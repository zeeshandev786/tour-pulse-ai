import { env } from '../../config/env.js';
import { fetchWithRetry } from '../../lib/fetch-with-retry.js';
import type { AutocompleteSuggestion, LatLng, PlaceDetails } from './geo.types.js';

const PLACES_BASE = 'https://places.googleapis.com/v1';

type AutocompleteResponse = {
  suggestions?: {
    placePrediction?: {
      placeId: string;
      text?: { text: string };
      structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
    };
  }[];
};

export async function autocomplete(input: string, sessionToken: string, bias?: LatLng): Promise<AutocompleteSuggestion[]> {
  if (!env.GOOGLE_MAPS_SERVER_KEY) return [];
  const res = await fetchWithRetry(`${PLACES_BASE}/places:autocomplete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env.GOOGLE_MAPS_SERVER_KEY,
      'X-Goog-FieldMask':
        'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat',
    },
    body: JSON.stringify({
      input,
      sessionToken,
      includedRegionCodes: ['us'],
      languageCode: 'en',
      ...(bias
        ? { locationBias: { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 50_000 } } }
        : {}),
    }),
  });
  const body = (await res.json()) as AutocompleteResponse;
  return (body.suggestions ?? [])
    .filter((s) => s.placePrediction)
    .slice(0, 5)
    .map((s) => {
      const p = s.placePrediction!;
      return {
        placeId: p.placeId,
        mainText: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
        secondaryText: p.structuredFormat?.secondaryText?.text ?? '',
        fullText: p.text?.text ?? '',
      };
    });
}

type AddressComponent = { longText: string; shortText: string; types: string[] };
type PlaceDetailsResponse = {
  id: string;
  formattedAddress: string;
  addressComponents?: AddressComponent[];
  location: { latitude: number; longitude: number };
};

function findComponent(components: AddressComponent[], type: string): AddressComponent | undefined {
  return components.find((c) => c.types.includes(type));
}

export async function getPlaceDetails(placeId: string, sessionToken?: string): Promise<PlaceDetails | null> {
  if (!env.GOOGLE_MAPS_SERVER_KEY) return null;
  const params = new URLSearchParams({ languageCode: 'en' });
  if (sessionToken) params.set('sessionToken', sessionToken);
  const res = await fetchWithRetry(`${PLACES_BASE}/places/${encodeURIComponent(placeId)}?${params}`, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': env.GOOGLE_MAPS_SERVER_KEY,
      'X-Goog-FieldMask': 'id,formattedAddress,addressComponents,location',
    },
  });
  if (res.status === 404) return null;
  const body = (await res.json()) as PlaceDetailsResponse;
  if (!body.location) return null;
  const components = body.addressComponents ?? [];
  const streetNumber = findComponent(components, 'street_number')?.longText;
  const route = findComponent(components, 'route')?.longText;
  const street = [streetNumber, route].filter(Boolean).join(' ') || null;
  const city =
    findComponent(components, 'locality')?.longText ??
    findComponent(components, 'postal_town')?.longText ??
    findComponent(components, 'sublocality')?.longText ??
    null;
  const state = findComponent(components, 'administrative_area_level_1')?.shortText ?? null;
  const zip = findComponent(components, 'postal_code')?.longText ?? null;

  return {
    placeId: body.id,
    formattedAddress: body.formattedAddress,
    street,
    city,
    state,
    zip,
    point: { type: 'Point', coordinates: [body.location.longitude, body.location.latitude] },
  };
}
