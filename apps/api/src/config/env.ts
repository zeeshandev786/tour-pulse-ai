import { z } from 'zod';

try {
  process.loadEnvFile();
} catch {
  // no .env file (e.g. in production, where the platform injects env vars) — ignore
}

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    APP_URL: z.string().url().default('http://localhost:4000'), // TEMP: was required
    MONGODB_URI: z.string().min(1),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SEC: z.coerce.number().int().positive().default(900),
    REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),

    // TEMP: optional; crypto.ts throws on use when missing
    CODES_ENCRYPTION_KEY: z
      .string()
      .optional()
      .transform((value, ctx) => {
        if (!value) return undefined;
        const buf = Buffer.from(value, 'base64');
        if (buf.length !== 32) {
          ctx.addIssue({
            code: 'custom',
            message: 'CODES_ENCRYPTION_KEY must decode from base64 to exactly 32 bytes',
          });
          return z.NEVER;
        }
        return buf;
      }),

    GOOGLE_MAPS_SERVER_KEY: z.string().default(''), // TEMP: was required
    GOOGLE_MAPS_BROWSER_KEY: z.string().default(''), // TEMP: was required
    GOOGLE_MAPS_MAP_ID: z.string().default(''), // TEMP: was required
    ROUTES_TRAFFIC_AWARE: z.string().optional().transform((v) => v === 'true' || v === '1'),
    MATRIX_MAX_ELEMENTS_PER_REQUEST: z.coerce.number().int().positive().default(100),

    MAX_STOPS_PER_TOUR: z.coerce.number().int().min(1).max(12).default(10),
    OPTIMIZE_DAILY_LIMIT: z.coerce.number().int().positive().default(50),

    // AI provider (Anthropic Claude)
    ANTHROPIC_API_KEY: z.string().optional(),
    AI_MODEL: z.string().default('claude-3-5-haiku-20241022'),
    AI_MAX_TOKENS_DEFAULT: z.coerce.number().int().positive().default(1024),
    AI_DAILY_LIMIT_PER_AGENT: z.coerce.number().int().positive().default(100),

    EMAIL_PROVIDER: z.enum(['console', 'resend', 'smtp']).default('console'),
    EMAIL_FROM: z.string().min(1),
    RESEND_API_KEY: z.string().optional(),
    SMTP_URL: z.string().optional(),

    LOG_LEVEL: z.string().default('info'),
  })
  .superRefine((value, ctx) => {
    if (value.EMAIL_PROVIDER === 'resend' && !value.RESEND_API_KEY) {
      ctx.addIssue({ code: 'custom', path: ['RESEND_API_KEY'], message: 'required when EMAIL_PROVIDER=resend' });
    }
    if (value.EMAIL_PROVIDER === 'smtp' && !value.SMTP_URL) {
      ctx.addIssue({ code: 'custom', path: ['SMTP_URL'], message: 'required when EMAIL_PROVIDER=smtp' });
    }
  });

function loadEnv() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment configuration:');
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  return parsed.data;
}

export const env = loadEnv();
export type Env = typeof env;
