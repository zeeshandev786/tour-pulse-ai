import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { locationSchema } from '../../lib/location.schema.js';

const encryptedSecretSchema = new Schema(
  {
    v: { type: Number, required: true, default: 1 },
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    ct: { type: String, required: true },
  },
  { _id: false },
);

const listingAgentSchema = new Schema(
  {
    name: { type: String, default: null },
    phone: { type: String, default: null },
    email: { type: String, default: null },
    brokerage: { type: String, default: null },
  },
  { _id: false },
);

const propertySchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    location: { type: locationSchema, required: true },
    label: { type: String, default: null, maxlength: 60 },
    mlsNumber: { type: String, default: null, maxlength: 30 },
    lockboxCode: { type: encryptedSecretSchema, default: null },
    gateCode: { type: encryptedSecretSchema, default: null },
    showingInstructions: { type: String, default: null, maxlength: 2000 },
    listingAgent: { type: listingAgentSchema, default: null },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

propertySchema.index({ agentId: 1, archivedAt: 1, updatedAt: -1 });
propertySchema.index({ agentId: 1, 'location.placeId': 1 });
propertySchema.index({ 'location.formattedAddress': 'text', label: 'text', mlsNumber: 'text' });

export type PropertyAttrs = InferSchemaType<typeof propertySchema>;
export type PropertyDoc = HydratedDocument<PropertyAttrs>;

export const Property = model('Property', propertySchema, 'properties');
