import { NextResponse } from "next/server";
import { getAllCollectors } from "@/lib/collectors/registry";

/**
 * TEMPORARY — verifies collectors work before we wire up the pipeline.
 * Delete this route once confirmed (same as the Step 2 /api/test route).
 *
 * Hits ONLY the first 2 collectors by default to avoid a slow request /
 * hammering Reddit while testing. Pass ?all=1 to run everything.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const runAll = searchParams.get("all") === "1";

  const collectors = getAllCollectors();
  const toRun = runAll ? collectors : collectors.slice(0, 2);

  const results = await Promise.allSettled(toRun.map((c) => c.collect()));

  const summary = results.map((r, i) => ({
    collector: toRun[i].name,
    status: r.status,
    count: r.status === "fulfilled" ? r.value.length : 0,
    sample:
      r.status === "fulfilled" && r.value.length > 0
        ? { title: r.value[0].title, url: r.value[0].url }
        : null,
    error: r.status === "rejected" ? String(r.reason) : undefined,
  }));

  return NextResponse.json({ collectorsRun: toRun.length, summary });
}
