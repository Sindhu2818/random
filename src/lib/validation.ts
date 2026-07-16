import { z } from "zod";

/**
 * Validates structured JSON returned by the AI analysis stage.
 * This is the last line of defense before scores hit the DB's
 * `check (score between 0 and 100)` constraints — validate here,
 * not there, so a bad AI response fails with a clear pipeline error
 * instead of a cryptic Postgres constraint violation.
 */
export const aiAnalysisSchema = z.object({
  qualityScore: z.number().int().min(0).max(100),
  horrorScore: z.number().int().min(0).max(100),
  mysteryScore: z.number().int().min(0).max(100),
  dramaScore: z.number().int().min(0).max(100),
  twistScore: z.number().int().min(0).max(100),
  emotionalScore: z.number().int().min(0).max(100),
  endingStrength: z.number().int().min(0).max(100),
  originalityScore: z.number().int().min(0).max(100),
  engagementPrediction: z.number().int().min(0).max(100),
  summary: z.string().min(10).max(1000),
  hook: z.string().min(5).max(300),
  suggestedCategory: z.enum(["horror", "drama", "mystery", "twist"]),
  keywords: z.array(z.string()).min(1).max(15),
});

export type AIAnalysisSchema = z.infer<typeof aiAnalysisSchema>;

/**
 * Validates a raw story pulled from a collector before it enters
 * the normalize stage. Catches malformed source data early.
 */
export const rawStorySchema = z.object({
  title: z.string().min(1),
  author: z.string().nullable(),
  content: z.string(),
  url: z.string().url(),
  sourceName: z.string().min(1),
  originalScore: z.number(),
  publishedAt: z.date(),
  raw: z.record(z.string(), z.unknown()),
});

/**
 * Server-side environment variables. Import and call `serverEnv()`
 * once at startup (or lazily on first use) rather than reading
 * process.env scattered across files — fail fast with a clear error
 * if something's missing, instead of a null-pointer three layers deep.
 */
const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  AI_PROVIDER: z.enum(["openai", "gemini", "grok"]).default("grok"),
  AI_FILTER_PROVIDER: z.enum(["openai", "gemini", "grok"]).optional(),
  AI_ANALYZE_PROVIDER: z.enum(["openai", "gemini", "grok"]).optional(),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-1.5-flash"),

  GROK_API_KEY: z.string().optional(),
  GROK_MODEL: z.string().default("grok-4-1-fast-non-reasoning"),

  CRON_SECRET: z.string().min(16, "CRON_SECRET should be a long random string"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Parses and validates process.env once, caches the result.
 * Throws immediately with a readable message if anything required
 * is missing — call this at the top of any API route / server action
 * that needs env vars, rather than reaching into process.env directly.
 */
export function serverEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
