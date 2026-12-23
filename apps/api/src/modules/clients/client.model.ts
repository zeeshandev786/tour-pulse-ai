import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const clientSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    fullName: { type: String, required: true, minlength: 1, maxlength: 100 },
    phone: { type: String, default: null },
    email: { type: String, default: null },
    notes: { type: String, default: null, maxlength: 1000 },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
clientSchema.index({ agentId: 1, archivedAt: 1, fullName: 1 });

export type ClientAttrs = InferSchemaType<typeof clientSchema>;
export type ClientDoc = HydratedDocument<ClientAttrs>;

export const Client = model('Client', clientSchema, 'clients');
