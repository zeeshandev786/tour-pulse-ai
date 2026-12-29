import mongoose, { Schema } from 'mongoose';
import type { AiFeature, AiProvider } from './ai.types.js';

export interface IAiUsage {
  agentId?: mongoose.Types.ObjectId;
  feature: AiFeature;
  provider: AiProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  success: boolean;
  error?: string;
  createdAt: Date;
}

const aiUsageSchema = new Schema<IAiUsage>(
  {
    agentId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    feature: { type: String, required: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, required: true, default: 0 },
    outputTokens: { type: Number, required: true, default: 0 },
    durationMs: { type: Number, required: true },
    success: { type: Boolean, required: true },
    error: { type: String },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  },
);

// TTL: auto-delete usage records after 90 days to control storage
aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
// Query index for per-agent usage reports
aiUsageSchema.index({ agentId: 1, feature: 1, createdAt: -1 });

export const AiUsage = mongoose.model<IAiUsage>('AiUsage', aiUsageSchema);
