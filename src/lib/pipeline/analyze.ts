import { analyzeStoryWithAI } from "@/lib/ai/ai-provider";
import { supabaseServer } from "@/lib/supabase/server";
import { Story, AIAnalysisResult } from "@/lib/types/story";
import { logger } from "@/lib/utils/logger";
import { serverEnv } from "@/lib/validation";

/**
 * Utility helper to sleep for a specified duration in milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Attempts to analyze a story using the AI provider with exponential backoff retries.
 */
export async function analyzeStoryWithRetry(
  story: Story,
  maxRetries = 3,
  initialDelayMs = 1000
): Promise<{ result: AIAnalysisResult; providerUsed: string }> {
  const env = serverEnv();
  const providerUsed = env.AI_ANALYZE_PROVIDER || env.AI_PROVIDER || "grok";
  let attempt = 0;

  while (true) {
    try {
      // Analyze using the provider
      const result = await analyzeStoryWithAI(story.title, story.content);
      return { result, providerUsed };
    } catch (error: unknown) {
      attempt++;
      const errorMessage = error instanceof Error ? error.message : String(error);

      if (attempt >= maxRetries) {
        logger.error(`AI analysis failed after ${maxRetries} attempts`, {
          storyId: story.id,
          title: story.title,
          error: errorMessage,
        });
        throw error;
      }

      const delay = initialDelayMs * Math.pow(2, attempt - 1);
      logger.warn(`AI analysis attempt ${attempt} failed, retrying in ${delay}ms`, {
        storyId: story.id,
        title: story.title,
        error: errorMessage,
      });

      await sleep(delay);
    }
  }
}

/**
 * Orchestrates the analysis of a single story:
 * 1. Executes AI analysis with retry.
 * 2. On success: Updates the story in the database with AI scores, summary, keywords, and metadata.
 * 3. On failure: Moves the story to the `rejected_stories` table and removes it from `stories`.
 * 
 * Returns true if the story was successfully analyzed, or false if it was rejected/failed.
 */
export async function processStoryAnalysis(story: Story): Promise<boolean> {
  const supabase = supabaseServer();
  const startTime = Date.now();

  try {
    const { result, providerUsed } = await analyzeStoryWithRetry(story);

    const now = new Date().toISOString();
    
    // Update the story record in DB
    const { error: updateError } = await supabase
      .from("stories")
      .update({
        quality_score: result.qualityScore,
        horror_score: result.horrorScore,
        mystery_score: result.mysteryScore,
        drama_score: result.dramaScore,
        twist_score: result.twistScore,
        emotional_score: result.emotionalScore,
        ending_strength: result.endingStrength,
        originality_score: result.originalityScore,
        engagement_prediction: result.engagementPrediction,
        ai_summary: result.summary,
        ai_hook: result.hook,
        ai_suggested_category: result.suggestedCategory,
        ai_keywords: result.keywords,
        ai_provider: providerUsed,
        analyzed_at: now,
        updated_at: now,
        // Sync tags with the AI generated keywords
        tags: Array.from(new Set([...(story.tags || []), ...result.keywords])),
      } as any)
      .eq("id", story.id);

    if (updateError) {
      throw new Error(`Failed to update story in database: ${updateError.message}`);
    }

    logger.info("Successfully analyzed and updated story", {
      storyId: story.id,
      title: story.title,
      durationMs: Date.now() - startTime,
      provider: providerUsed,
    });

    return true;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Analysis process failed. Moving story to rejected_stories table.", {
      storyId: story.id,
      title: story.title,
      error: err.message,
    });

    try {
      const now = new Date().toISOString();

      // 1. Insert into rejected_stories
      const { error: rejectError } = await supabase.from("rejected_stories").insert({
        title: story.title,
        url: story.url,
        source: story.source,
        source_name: story.sourceName,
        rejection_reason: "analysis_failed",
        rejection_detail: err.message,
        rejected_at: now,
        raw_data: {
          failed_story_id: story.id,
          author: story.author,
          content: story.content,
          original_score: story.originalScore,
          published_at: story.publishedAt,
          category: story.category,
          reading_time_minutes: story.readingTimeMinutes,
          collected_at: story.collectedAt,
          analysis_failure_stack: err.stack,
        },
      });

      if (rejectError) {
        logger.error("Critical: Failed to insert into rejected_stories", {
          storyId: story.id,
          error: rejectError.message,
        });
      }

      // 2. Delete from stories to avoid getting stuck
      const { error: deleteError } = await supabase
        .from("stories")
        .delete()
        .eq("id", story.id);

      if (deleteError) {
        logger.error("Critical: Failed to delete story after rejection", {
          storyId: story.id,
          error: deleteError.message,
        });
      }
    } catch (dbErr: unknown) {
      const dbError = dbErr instanceof Error ? dbErr : new Error(String(dbErr));
      logger.error("Failed executing database rejection flow", {
        storyId: story.id,
        error: dbError.message,
      });
    }

    return false;
  }
}
