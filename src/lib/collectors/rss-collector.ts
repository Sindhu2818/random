import Parser from "rss-parser";
import { cleanStoryContent } from "../utils/text";
import { logger } from "../utils/logger";
import type { Category, Collector, RawStory } from "./types";

const parser = new Parser({
  timeout: 15_000,
  headers: {
    "User-Agent":
      process.env.REDDIT_USER_AGENT ||
      "story-aggregator/1.0 (personal project)",
  },
});

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Creates an RSS-based collector. Works for any standard RSS/Atom feed —
 * Reddit's own /.rss feeds (fallback if JSON endpoints ever get blocked),
 * or genuinely non-Reddit sources added later.
 *
 * sourceName is a free-form label (e.g. "shortstories" or a domain) used
 * for grouping/logging — it does not need to match a subreddit.
 */
export function createRssCollector(
  feedUrl: string,
  sourceName: string,
  category: Category
): Collector {
  return {
    name: `rss:${sourceName}`,
    category,
    async collect(): Promise<RawStory[]> {
      try {
        const feed = await parser.parseURL(feedUrl);
        const cutoff = Date.now() - SEVEN_DAYS_MS;

        const stories: RawStory[] = (feed.items || [])
          .filter((item) => {
            const published = item.isoDate ? new Date(item.isoDate).getTime() : 0;
            return published >= cutoff;
          })
          .map((item) => {
            const content = cleanStoryContent(
              item.contentSnippet || item.content || ""
            );
            return {
              sourceId: item.guid || item.link || item.title || crypto.randomUUID(),
              source: "rss" as const,
              sourceName,
              category,
              title: item.title || "(untitled)",
              author: item.creator || item.author || "unknown",
              url: item.link || feedUrl,
              content,
              createdAt: item.isoDate || new Date().toISOString(),
              score: 0, // RSS has no upvote signal; AI analysis carries more
              raw: item,
            };
          });

        logger.info("rss_collector_done", {
          feedUrl,
          sourceName,
          count: stories.length,
        });

        return stories;
      } catch (err) {
        // Same contract as the Reddit collector: log and return empty,
        // never throw — one dead feed must not kill the pipeline run.
        logger.error("rss_collector_failed", {
          feedUrl,
          sourceName,
          error: err instanceof Error ? err.message : String(err),
        });
        return [];
      }
    },
  };
}
