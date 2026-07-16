import { supabaseServer } from "@/lib/supabase/server";
import { NormalizedStory, RejectionReason } from "@/lib/types/story";
import { logger } from "@/lib/utils/logger";

export interface DedupeRejectedResult {
  story: NormalizedStory;
  reason: RejectionReason;
  detail: string;
}

export interface DedupeResult {
  unique: NormalizedStory[];
  duplicate: DedupeRejectedResult[];
}

/**
 * Deduplicates a list of NormalizedStory objects against the current batch and the database.
 * Higher scoring stories are preserved in case of intra-batch conflicts.
 */
export async function deduplicateStories(stories: NormalizedStory[]): Promise<DedupeResult> {
  const unique: NormalizedStory[] = [];
  const duplicate: DedupeRejectedResult[] = [];

  if (stories.length === 0) {
    return { unique, duplicate };
  }

  // --- Step 1: Intra-batch Deduplication ---
  // Sort stories by originalScore descending, so we prioritize keeping the highest scoring story
  const sortedStories = [...stories].sort((a, b) => b.originalScore - a.originalScore);

  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const seenHashes = new Set<string>();

  const batchFiltered: NormalizedStory[] = [];

  for (const story of sortedStories) {
    const url = story.url.toLowerCase();
    const title = story.normalizedTitle;
    const hash = story.contentHash;

    if (seenUrls.has(url)) {
      duplicate.push({
        story,
        reason: "duplicate_url",
        detail: "Duplicate URL found within the current collection batch.",
      });
      continue;
    }

    if (seenTitles.has(title)) {
      duplicate.push({
        story,
        reason: "duplicate_title",
        detail: `Duplicate normalized title "${title}" found within the current collection batch.`,
      });
      continue;
    }

    if (seenHashes.has(hash)) {
      duplicate.push({
        story,
        reason: "duplicate_content",
        detail: "Duplicate content hash found within the current collection batch.",
      });
      continue;
    }

    // Add to seen sets and preserve in batchFiltered
    seenUrls.add(url);
    seenTitles.add(title);
    seenHashes.add(hash);
    batchFiltered.push(story);
  }

  if (batchFiltered.length === 0) {
    return { unique, duplicate };
  }

  // --- Step 2: Database Deduplication ---
  try {
    const urls = batchFiltered.map((s) => s.url);
    const titles = batchFiltered.map((s) => s.normalizedTitle);
    const hashes = batchFiltered.map((s) => s.contentHash);

    const supabase = supabaseServer();

    // Query DB for existing stories with matching urls, titles, or hashes
    const [urlRes, titleRes, hashRes] = await Promise.all([
      supabase.from("stories").select("url").in("url", urls),
      supabase.from("stories").select("normalized_title").in("normalized_title", titles),
      supabase.from("stories").select("content_hash").in("content_hash", hashes),
    ]);

    if (urlRes.error) throw new Error(`DB Url check failed: ${urlRes.error.message}`);
    if (titleRes.error) throw new Error(`DB Title check failed: ${titleRes.error.message}`);
    if (hashRes.error) throw new Error(`DB Hash check failed: ${hashRes.error.message}`);

    const dbUrls = new Set((urlRes.data || []).map((r) => r.url.toLowerCase()));
    const dbTitles = new Set((titleRes.data || []).map((r) => r.normalized_title));
    const dbHashes = new Set((hashRes.data || []).map((r) => r.content_hash));

    for (const story of batchFiltered) {
      const url = story.url.toLowerCase();
      const title = story.normalizedTitle;
      const hash = story.contentHash;

      if (dbUrls.has(url)) {
        duplicate.push({
          story,
          reason: "duplicate_url",
          detail: "URL already exists in the database.",
        });
        continue;
      }

      if (dbTitles.has(title)) {
        duplicate.push({
          story,
          reason: "duplicate_title",
          detail: `Normalized title "${title}" already exists in the database.`,
        });
        continue;
      }

      if (dbHashes.has(hash)) {
        duplicate.push({
          story,
          reason: "duplicate_content",
          detail: "Content hash already exists in the database.",
        });
        continue;
      }

      unique.push(story);
    }
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Error during database deduplication", {
      error: err.message,
      stack: err.stack,
    });
    // In case of DB error, we fail safe and reject all stories to prevent database constraint violations
    for (const story of batchFiltered) {
      duplicate.push({
        story,
        reason: "duplicate_url",
        detail: `Database query failed during deduplication: ${err.message}`,
      });
    }
  }

  return { unique, duplicate };
}
