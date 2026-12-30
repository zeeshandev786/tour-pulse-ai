import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { createLogger } from '../../lib/logger.js';
import { AiUsage } from './ai.usage.model.js';
import type { AiRequest, AiResult, AiProvider } from './ai.types.js';

const logger = createLogger('AiService');

// Default model — can be overridden via AI_MODEL env var
// Using claude-haiku-5-5: fastest and most cost-efficient current Anthropic model
// $0.10/M input tokens, $0.50/M output tokens (prompts ≤100K tokens)
const DEFAULT_MODEL = process.env.AI_MODEL ?? 'claude-haiku-5-5';
const PROVIDER: AiProvider = 'anthropic';

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

/**
 * Call the AI provider with a structured response schema.
 * - Uses Anthropic tool_use to enforce a strict JSON schema
 * - Records usage to MongoDB for per-agent tracking and limits
 * - Never includes property access codes in the prompt (enforced by callers)
 */
export async function structuredAiCall<T extends z.ZodTypeAny>(
  req: AiRequest<T>,
): Promise<AiResult<z.infer<T>>> {
  const start = Date.now();
  const model = DEFAULT_MODEL;

  const jsonSchema = zodToJsonSchema(req.schema, { name: 'Response', $refStrategy: 'none' });
  // zodToJsonSchema wraps in definitions — extract the root definition
  const jsr = jsonSchema as Record<string, Record<string, unknown>>;
  const toolSchema = jsr.definitions?.Response ?? jsr.$defs?.Response ?? jsonSchema;

  try {
    const client = getClient();

    const message = await client.messages.create({
      model,
      max_tokens: req.maxTokens ?? 1024,
      system: req.system,
      tools: [
        {
          name: 'respond',
          description: 'Return structured data matching the provided schema.',
          input_schema: toolSchema as Anthropic.Tool['input_schema'],
        },
      ],
      tool_choice: { type: 'tool', name: 'respond' },
      messages: [{ role: 'user', content: req.prompt }],
    });

    const toolUse = message.content.find((b) => b.type === 'tool_use');
    if (!toolUse || toolUse.type !== 'tool_use') {
      throw new Error('AI did not return a tool_use block');
    }

    const parsed = req.schema.parse(toolUse.input);
    const durationMs = Date.now() - start;

    await AiUsage.create({
      agentId: req.agentId,
      feature: req.feature,
      provider: PROVIDER,
      model,
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      durationMs,
      success: true,
    }).catch((err) => logger.warn('Failed to record AI usage', err));

    return {
      data: parsed,
      usage: {
        model,
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        durationMs,
      },
    };
  } catch (err) {
    const durationMs = Date.now() - start;

    await AiUsage.create({
      agentId: req.agentId,
      feature: req.feature,
      provider: PROVIDER,
      model,
      inputTokens: 0,
      outputTokens: 0,
      durationMs,
      success: false,
      error: err instanceof Error ? err.message : String(err),
    }).catch(() => {});

    logger.error('AI call failed', { feature: req.feature, error: err });
    throw err;
  }
}

/**
 * Quick connectivity test — validates the API key and returns a structured response.
 * Used in Milestone 2 acceptance test.
 */
export async function validateAiConnectivity(agentId?: string): Promise<{
  ok: boolean;
  model: string;
  provider: AiProvider;
  sampleResponse: { message: string; tourCount: number };
}> {
  const schema = z.object({
    message: z.string(),
    tourCount: z.number().int().nonnegative(),
  });

  const result = await structuredAiCall({
    system: 'You are a helpful assistant for TourPulse AI, a real-estate tour management application.',
    prompt:
      'Return a short welcome message for TourPulse AI and set tourCount to 3 as a test value.',
    schema,
    maxTokens: 256,
    feature: 'validate',
    agentId,
  });

  return {
    ok: true,
    model: result.usage.model,
    provider: PROVIDER,
    sampleResponse: result.data,
  };
}
