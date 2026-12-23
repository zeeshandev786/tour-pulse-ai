export type LocationDTO = {
  placeId: string | null;
  formattedAddress: string;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  lat: number;
  lng: number;
};

// Mongoose's InferSchemaType marks defaulted/nested subdocument fields as possibly `undefined`
// even though the schema always populates them — so this accepts the loose shape and defaults.
type LocationLike = {
  placeId?: string | null;
  formattedAddress: string;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  point?: { coordinates: number[] } | null;
};

export function toLocationDTO(location: LocationLike): LocationDTO {
  const [lng = 0, lat = 0] = location.point?.coordinates ?? [];
  return {
    placeId: location.placeId ?? null,
    formattedAddress: location.formattedAddress,
    street: location.street ?? null,
    city: location.city ?? null,
    state: location.state ?? null,
    zip: location.zip ?? null,
    lat,
    lng,
  };
}
