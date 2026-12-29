import { z } from 'zod';

/** Supported AI providers */
export type AiProvider = 'anthropic' | 'openai';

/** A single structured AI request */
export interface AiRequest<T extends z.ZodTypeAny> {
  /** System prompt */
  system: string;
  /** User message */
  prompt: string;
  /** Zod schema the response must conform to */
  schema: T;
  /** Max tokens to generate (default 1024) */
  maxTokens?: number;
  /** Agent ID for per-agent usage tracking */
  agentId?: string;
  /** Feature label for usage tracking (e.g. 'daily_briefing', 'buyer_match') */
  feature: AiFeature;
}

/** Labelled AI features for usage tracking */
export type AiFeature =
  | 'validate'          // M2 validation test
  | 'daily_briefing'    // AI02
  | 'buyer_match'       // AI03
  | 'post_tour'         // AI04
  | 'followup_draft'    // AI05
  | 'ask'               // AI06
  | 'proactive';        // AI07

/** Usage record stored per call */
export interface AiUsageRecord {
  agentId?: string;
  feature: AiFeature;
  provider: AiProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  success: boolean;
  error?: string;
  timestamp: Date;
}

/** Result of a structured AI call */
export interface AiResult<T> {
  data: T;
  usage: Pick<AiUsageRecord, 'inputTokens' | 'outputTokens' | 'durationMs' | 'model'>;
}
