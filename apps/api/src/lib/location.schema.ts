import { Schema } from 'mongoose';

// A bare `required: true` on [Number] leaves Mongoose's InferSchemaType treating the parent as
// optional; wrapping it in its own sub-schema with `required: true` at the field level fixes that.
const geoPointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false },
);

// Shared by users (startLocation), properties and tour stops — see 03_data_model.md's `Location` type.
export const locationSchema = new Schema(
  {
    placeId: { type: String, default: null },
    formattedAddress: { type: String, required: true },
    street: { type: String, default: null },
    city: { type: String, default: null },
    state: { type: String, default: null },
    zip: { type: String, default: null },
    point: { type: geoPointSchema, required: true },
  },
  { _id: false },
);

export { geoPointSchema };

export type LocationDoc = {
  placeId: string | null;
  formattedAddress: string;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  point: { type: 'Point'; coordinates: [number, number] };
};
