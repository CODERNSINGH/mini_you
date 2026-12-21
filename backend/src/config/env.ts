/**
 * Centralised, validated environment config.
 * The app refuses to boot with a clear error if a required variable is missing,
 * instead of failing later in some random request.
 */
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),

  DATABASE_URL: z.string().min(1),

  GROQ_API_KEY: z.string().min(1),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
  /** Comma-separated models tried in order when the primary is rate-limited. */
  GROQ_FALLBACK_MODELS: z
    .string()
    .default('openai/gpt-oss-20b')
    .transform((v) => v.split(',').map((m) => m.trim()).filter(Boolean)),

  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  GOOGLE_REDIRECT_URI: z.string().default('http://localhost:4000/api/auth/google/callback'),
  GMAIL_PUBSUB_TOPIC: z.string().default(''),
  PUBSUB_VERIFICATION_TOKEN: z.string().default(''),

  EXPO_ACCESS_TOKEN: z.string().optional(),
  KEEP_ALIVE_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`   • ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;
export const isGoogleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
