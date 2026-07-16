import { RawStory } from "@/lib/collectors/types";
import { NormalizedStory } from "@/lib/types/story";
import { cleanStoryContent, normalizeTitle, hashContent, estimateReadingTime } from "@/lib/utils/text";
import { logger } from "@/lib/utils/logger";

/**
 * Normalizes a RawStory from a collector into a standard NormalizedStory.
 * Catches validation errors and malformed data, returning null if the story is invalid.
 */
export function normalizeStory(rawStory: RawStory): NormalizedStory | null {
  try {
    if (!rawStory) {
      logger.warn("Received empty raw story in normalize stage", {});
      return null;
    }

    const title = (rawStory.title || "").trim();
    const content = rawStory.content || "";
    const url = (rawStory.url || "").trim();
    const sourceName = (rawStory.sourceName || "").trim();

    if (!title) {
      logger.warn("Raw story missing title, skipping normalization", { url });
      return null;
    }
    if (!content) {
      logger.warn("Raw story missing content, skipping normalization", { title, url });
      return null;
    }
    if (!url) {
      logger.warn("Raw story missing url, skipping normalization", { title });
      return null;
    }
    if (!sourceName) {
      logger.warn("Raw story missing sourceName, skipping normalization", { title, url });
      return null;
    }

    // Use utils to clean and format content
    const cleanedContent = cleanStoryContent(content);
    if (!cleanedContent) {
      logger.warn("Cleaned content is empty, skipping story", { title, url });
      return null;
    }

    const normalizedTitle = normalizeTitle(title);
    const contentHash = hashContent(cleanedContent);
    const readingTimeMinutes = estimateReadingTime(cleanedContent);

    // Validate published date
    let publishedAt: Date;
    if (rawStory.createdAt) {
      publishedAt = new Date(rawStory.createdAt);
      if (isNaN(publishedAt.getTime())) {
        publishedAt = new Date();
      }
    } else {
      publishedAt = new Date();
    }

    // Construct raw record safely
    const rawRecord: Record<string, unknown> = {};
    if (rawStory.raw && typeof rawStory.raw === "object") {
      Object.assign(rawRecord, rawStory.raw);
    } else {
      rawRecord.originalRaw = rawStory.raw;
    }

    // Capture standard raw fields if not already captured
    if (rawStory.sourceId) rawRecord.sourceId = rawStory.sourceId;
    if (rawStory.numComments !== undefined) rawRecord.numComments = rawStory.numComments;

    const normalized: NormalizedStory = {
      title,
      author: rawStory.author ? rawStory.author.trim() : null,
      content: cleanedContent,
      url,
      source: rawStory.source,
      sourceName,
      normalizedTitle,
      contentHash,
      originalScore: typeof rawStory.score === "number" ? rawStory.score : 0,
      publishedAt,
      readingTimeMinutes,
      category: rawStory.category,
      tags: [],
      raw: rawRecord,
    };

    return normalized;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Error normalizing raw story", {
      error: err.message,
      stack: err.stack,
      url: rawStory?.url,
    });
    return null;
  }
}
