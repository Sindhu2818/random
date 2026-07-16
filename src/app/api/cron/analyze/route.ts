import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { mapStoryRow } from "@/lib/supabase/mappers";
import { processStoryAnalysis } from "@/lib/pipeline/analyze";
import { serverEnv } from "@/lib/validation";
import { logger } from "@/lib/utils/logger";

// Hobby plan limit is 60 seconds
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const startTime = Date.now();
  const env = serverEnv();
  const authHeader = req.headers.get("Authorization");

  if (!authHeader || authHeader !== `Bearer ${env.CRON_SECRET}`) {
    logger.warn("Unauthorized attempt to access analysis cron endpoint", {
      ip: req.headers.get("x-forwarded-for"),
    });
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  logger.info("Analysis cron triggered", {});
  const supabase = supabaseServer();

  try {
    // 1. Fetch up to 10 un-analyzed stories
    // Prioritize by original_score desc to analyze high-performing stories first
    const { data: storyRows, error: fetchError } = await supabase
      .from("stories")
      .select("*")
      .is("analyzed_at", null)
      .order("original_score", { ascending: false })
      .limit(10);

    if (fetchError) {
      throw new Error(`Failed to fetch un-analyzed stories: ${fetchError.message}`);
    }

    if (!storyRows || storyRows.length === 0) {
      logger.info("No un-analyzed stories found, ending cron run", {});
      return NextResponse.json({
        message: "No stories to analyze",
        analyzedCount: 0,
      });
    }

    const stories = storyRows.map(mapStoryRow);
    logger.info(`Found ${stories.length} stories to analyze`, {});

    let successCount = 0;
    let failureCount = 0;
    const processedStoryIds: string[] = [];

    // 2. Process stories sequentially to respect rate limits and manage execution time
    for (const story of stories) {
      // If we've run for more than 50 seconds, stop processing to return a response before Vercel times out (60s)
      const elapsedMs = Date.now() - startTime;
      if (elapsedMs > 50000) {
        logger.warn("Approaching Vercel 60s execution limit (50s elapsed). Stopping loop.", {
          processedCount: processedStoryIds.length,
          remainingCount: stories.length - processedStoryIds.length,
        });
        break;
      }

      const success = await processStoryAnalysis(story);
      if (success) {
        successCount++;
      } else {
        failureCount++;
      }
      processedStoryIds.push(story.id);
    }

    // 3. Update collection runs if applicable
    // Note: We can log stats about the run
    const durationMs = Date.now() - startTime;
    logger.info("Analysis cron completed", {
      attempted: processedStoryIds.length,
      successes: successCount,
      failures: failureCount,
      durationMs,
    });

    return NextResponse.json({
      message: "Analysis run completed",
      attempted: processedStoryIds.length,
      successes: successCount,
      failures: failureCount,
      durationMs,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Analysis cron crashed with critical error", {
      error: err.message,
      stack: err.stack,
    });

    return new NextResponse(
      JSON.stringify({
        error: "Analysis execution failed",
        message: err.message,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
