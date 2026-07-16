import { NextRequest, NextResponse } from "next/server";
import { runCollectionPipeline } from "@/lib/pipeline/run-pipeline";
import { serverEnv } from "@/lib/validation";
import { logger } from "@/lib/utils/logger";

// Vercel cron endpoints can run up to 60 seconds on the Hobby plan
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const startTime = Date.now();
  
  try {
    const env = serverEnv();
    const authHeader = req.headers.get("Authorization");

    if (!authHeader || authHeader !== `Bearer ${env.CRON_SECRET}`) {
      logger.warn("Unauthorized attempt to access collection cron endpoint", {
        ip: req.headers.get("x-forwarded-for"),
      });
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    logger.info("Collection cron triggered", {});
    const summary = await runCollectionPipeline();

    const durationMs = Date.now() - startTime;
    logger.info("Collection cron completed successfully", {
      runId: summary.runId,
      status: summary.status,
      durationMs,
    });

    return NextResponse.json({
      message: "Collection completed successfully",
      summary,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Collection cron crashed with critical error", {
      error: err.message,
      stack: err.stack,
    });

    return new NextResponse(
      JSON.stringify({
        error: "Pipeline execution failed",
        message: err.message,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
