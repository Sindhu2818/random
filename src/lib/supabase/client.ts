import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Browser-safe Supabase client. Uses the public anon key, which — per
 * our RLS setup in schema.sql — has NO table access. This client exists
 * for future use (e.g. auth) but the dashboard currently reads through
 * server components / API routes using the service-role client instead.
 *
 * Never import supabase/server.ts into a "use client" component.
 */
export const supabaseBrowser = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
