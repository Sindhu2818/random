import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { serverEnv } from "@/lib/validation";

/**
 * Server-only Supabase client using the service_role key, which bypasses
 * RLS entirely. This is the client used by:
 *   - API routes (dashboard data fetching, favorite/archive actions)
 *   - The cron collection pipeline
 *
 * The `server-only` import guarantees a build-time error if this file
 * is ever accidentally imported into client-side code — do not remove it.
 */
export function supabaseServer() {
  const env = serverEnv();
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
