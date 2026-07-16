import { getAllCollectors } from "@/lib/collectors/registry";
import { normalizeStory } from "./normalize";
import { filterStories, RejectedResult } from "./filter";
import { deduplicateStories, DedupeRejectedResult } from "./dedupe";
import { supabaseServer } from "@/lib/supabase/server";
import { PipelineError, NormalizedStory } from "@/lib/types/story";
import { logger } from "@/lib/utils/logger";
import { RawStory } from "@/lib/collectors/types";

export interface PipelineSummary {
  runId: string;
  status: "completed" | "failed";
  storiesCollected: number;
  storiesRejected: number;
  storiesDuplicate: number;
  storiesStored: number;
  sourcesAttempted: string[];
  sourcesFailed: string[];
  errors: PipelineError[];
  durationMs: number;
}

/**
 * Runs the entire ingestion pipeline up to the storage phase.
 * Does NOT run AI analysis to comply with Vercel's 60-second limit.
 */
export async function runCollectionPipeline(): Promise<PipelineSummary> {
  const startTime = Date.now();
  const now = new Date().toISOString();
  const supabase = supabaseServer();

  const collectors = getAllCollectors();
  const sourcesAttempted = collectors.map((c) => c.name);
  const sourcesFailed: string[] = [];
  const errors: PipelineError[] = [];

  logger.info("Starting story collection pipeline", { sourcesAttempted });

  // 1. Create running collection run record in DB
  const { data: runData, error: runError } = await supabase
    .from("collection_runs")
    .insert({
      status: "running",
      started_at: now,
      sources_attempted: sourcesAttempted,
      sources_failed: [],
      stories_collected: 0,
      stories_rejected: 0,
      stories_duplicate: 0,
      stories_analyzed: 0,
      stories_stored: 0,
      errors: [],
    })
    .select("id")
    .single();

  if (runError || !runData) {
    logger.error("Failed to initialize collection run in DB", { error: runError });
    throw new Error(`Failed to initialize collection run: ${runError?.message}`);
  }

  const runId = runData.id;
  const rawStories: RawStory[] = [];

  // 2. Fetch raw stories from all collectors
  for (const collector of collectors) {
    try {
      logger.info(`Running collector: ${collector.name}`, { category: collector.category });
      const collected = await collector.collect();
      logger.info(`Collector ${collector.name} fetched ${collected.length} stories`, {});
      rawStories.push(...collected);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error(`Collector failed: ${collector.name}`, { error: err.message });
      sourcesFailed.push(collector.name);
      errors.push({
        stage: "collect",
        source: collector.name,
        message: `Collector failed: ${err.message}`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  // 3. Normalize raw stories
  const normalizedStories: NormalizedStory[] = [];
  let normalizationRejections = 0;

  for (const raw of rawStories) {
    const norm = normalizeStory(raw);
    if (norm) {
      normalizedStories.push(norm);
    } else {
      normalizationRejections++;
      // Increment rejected count due to bad raw payload
    }
  }

  logger.info("Normalization complete", {
    inputRawCount: rawStories.length,
    normalizedCount: normalizedStories.length,
    failedNormalizationCount: normalizationRejections,
  });

  // 4. Quality Filter stage
  const { accepted: filteredAccepted, rejected: filteredRejected } = filterStories(normalizedStories);
  logger.info("Quality filtering complete", {
    passed: filteredAccepted.length,
    rejected: filteredRejected.length,
  });

  // 5. Deduplication stage (Check batch and DB in one go)
  let deduplicatedUnique: NormalizedStory[] = [];
  let deduplicatedDuplicates: DedupeRejectedResult[] = [];

  try {
    const dedupeResult = await deduplicateStories(filteredAccepted);
    deduplicatedUnique = dedupeResult.unique;
    deduplicatedDuplicates = dedupeResult.duplicate;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Pipeline deduplication stage failed globally", { error: err.message });
    errors.push({
      stage: "dedupe",
      message: `Deduplication stage failed: ${err.message}`,
      timestamp: new Date().toISOString(),
    });
    // Fail-safe: empty unique, treat remaining as duplicates to avoid DB constraint failures
    deduplicatedDuplicates = filteredAccepted.map((story) => ({
      story,
      reason: "duplicate_url" as const,
      detail: `Deduplication failed: ${err.message}`,
    }));
  }

  logger.info("Deduplication complete", {
    unique: deduplicatedUnique.length,
    duplicates: deduplicatedDuplicates.length,
  });

  // 6. Write Rejected Stories to DB
  const rejectedToInsert = [
    ...filteredRejected.map((r) => ({
      title: r.story.title,
      url: r.story.url,
      source: r.story.source,
      source_name: r.story.sourceName,
      rejection_reason: r.reason,
      rejection_detail: r.detail,
      raw_data: r.story.raw || {},
      rejected_at: new Date().toISOString(),
    })),
    ...deduplicatedDuplicates.map((d) => ({
      title: d.story.title,
      url: d.story.url,
      source: d.story.source,
      source_name: d.story.sourceName,
      rejection_reason: d.reason,
      rejection_detail: d.detail,
      raw_data: d.story.raw || {},
      rejected_at: new Date().toISOString(),
    })),
  ];

  if (rejectedToInsert.length > 0) {
    try {
      const { error: insertRejectError } = await supabase
        .from("rejected_stories")
        .insert(rejectedToInsert);

      if (insertRejectError) {
        logger.error("Failed to bulk store rejected stories", { error: insertRejectError });
        errors.push({
          stage: "store",
          message: `Failed to insert rejected stories: ${insertRejectError.message}`,
          timestamp: new Date().toISOString(),
        });
      } else {
        logger.info(`Stored ${rejectedToInsert.length} rejected stories in DB`, {});
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error("Exception during storing rejected stories", { error: err.message });
      errors.push({
        stage: "store",
        message: `Exception inserting rejected stories: ${err.message}`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  // 7. Write Accepted Unique Stories to DB
  let storiesStoredCount = 0;

  if (deduplicatedUnique.length > 0) {
    const storiesToInsert = deduplicatedUnique.map((story) => ({
      title: story.title,
      author: story.author,
      content: story.content,
      url: story.url,
      source: story.source,
      source_name: story.sourceName,
      normalized_title: story.normalizedTitle,
      content_hash: story.contentHash,
      original_score: story.originalScore,
      published_at: story.publishedAt.toISOString(),
      reading_time_minutes: story.readingTimeMinutes,
      category: story.category,
      tags: story.tags || [],
      status: "active" as const,
      collected_at: new Date().toISOString(),
    }));

    try {
      // Attempt bulk insert
      const { error: insertStoriesError } = await supabase
        .from("stories")
        .insert(storiesToInsert);

      if (insertStoriesError) {
        logger.warn("Bulk insert of stories failed, falling back to individual inserts...", {
          error: insertStoriesError.message,
        });

        // Fallback to individual inserts so one bad row doesn't break the whole batch
        for (const storyRow of storiesToInsert) {
          const { error: indError } = await supabase.from("stories").insert(storyRow);
          if (indError) {
            logger.error(`Failed to store story: "${storyRow.title}"`, { error: indError.message });
            errors.push({
              stage: "store",
              source: storyRow.source_name,
              message: `Failed to store story "${storyRow.title}": ${indError.message}`,
              timestamp: new Date().toISOString(),
            });
          } else {
            storiesStoredCount++;
          }
        }
      } else {
        storiesStoredCount = storiesToInsert.length;
        logger.info(`Successfully stored ${storiesStoredCount} stories in DB via bulk insert`, {});
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error("Exception during storing stories", { error: err.message });
      errors.push({
        stage: "store",
        message: `Exception inserting stories: ${err.message}`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  // Calculate final statistics
  const durationMs = Date.now() - startTime;
  const finalStatus = errors.length > 0 && storiesStoredCount === 0 ? "failed" : "completed";
  const storiesRejectedCount = filteredRejected.length + normalizationRejections;
  const storiesDuplicateCount = deduplicatedDuplicates.length;

  logger.info("Updating collection run final status in DB", {
    runId,
    finalStatus,
    storiesCollected: rawStories.length,
    storiesRejectedCount,
    storiesDuplicateCount,
    storiesStoredCount,
  });

  // 8. Update Collection Run record in DB with statistics
  try {
    const { error: updateRunError } = await supabase
      .from("collection_runs")
      .update({
        status: finalStatus,
        completed_at: new Date().toISOString(),
        sources_failed: sourcesFailed,
        stories_collected: rawStories.length,
        stories_rejected: storiesRejectedCount,
        stories_duplicate: storiesDuplicateCount,
        stories_stored: storiesStoredCount,
        errors: errors as unknown[], // Cast to unknown[] matching Database type
      })
      .eq("id", runId);

    if (updateRunError) {
      logger.error("Failed to update final status of collection run", { error: updateRunError });
    }
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Exception updating final status of collection run", { error: err.message });
  }

  return {
    runId,
    status: finalStatus,
    storiesCollected: rawStories.length,
    storiesRejected: storiesRejectedCount,
    storiesDuplicate: storiesDuplicateCount,
    storiesStored: storiesStoredCount,
    sourcesAttempted,
    sourcesFailed,
    errors,
    durationMs,
  };
}
