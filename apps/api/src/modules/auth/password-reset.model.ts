import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const passwordResetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type PasswordResetDoc = HydratedDocument<InferSchemaType<typeof passwordResetSchema>>;

export const PasswordReset = model('PasswordReset', passwordResetSchema, 'password_resets');
