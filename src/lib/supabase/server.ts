import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { serverEnv } from "@/lib/validation";
import { logger } from "@/lib/utils/logger";

export function supabaseServer() {
  const env = serverEnv();

  // TEMPORARY DIAGNOSTIC — remove after debugging
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  logger.info("Supabase server client diagnostic", {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    keyLength: key?.length ?? 0,
    keyPrefix: key?.slice(0, 8) ?? "MISSING",
    keySuffix: key?.slice(-6) ?? "MISSING",
    keyHasQuotes: key?.startsWith('"') || key?.endsWith('"') || false,
    keyHasWhitespace: key !== key?.trim(),
  });

  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}