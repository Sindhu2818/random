import { fetchRedditRss, type RedditRssEntry } from "./reddit-fetch";
import { cleanStoryContent } from "../utils/text";
import { logger } from "../utils/logger";
import type { Category, Collector, RawStory } from "./types";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** Decodes the HTML entities Reddit's RSS feed double-escapes (e.g. &amp;#39;). */
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;#39;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;quot;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&amp;amp;/g, "&")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#32;/g, " ");
}

/**
 * Reddit's RSS content field wraps the real post body in an SC_OFF/SC_ON
 * comment pair, then appends a "submitted by /u/x [link] [comments]"
 * footer starting at "<!-- SC_ON -->". Cut everything from that marker
 * onward, decode entities, then strip remaining HTML tags.
 */
function stripRedditFooterAndHtml(html: string): string {
  const footerIndex = html.indexOf("<!-- SC_ON -->");
  const body = footerIndex !== -1 ? html.slice(0, footerIndex) : html;

  return decodeHtmlEntities(body)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toRawStory(
  entry: RedditRssEntry,
  subreddit: string,
  category: Category
): RawStory {
  return {
    sourceId: entry.id,
    source: "reddit",
    sourceName: subreddit,
    category,
    title: decodeHtmlEntities(entry.title),
    author: entry.author,
    url: entry.link,
    content: cleanStoryContent(stripRedditFooterAndHtml(entry.contentHtml)),
    createdAt: new Date(entry.publishedAt).toISOString(),
    // Reddit's RSS feed does not expose upvote score or comment count —
    // both fields are dropped from collection per product decision.
    // Downstream ranking should rely on the AI-generated scores instead.
    raw: entry,
  };
}

async function fetchListing(
  subreddit: string,
  listing: "new" | "top",
  params: string
): Promise<RedditRssEntry[]> {
  const url = `https://old.reddit.com/r/${subreddit}/${listing}/.rss${params ? `?${params}` : ""}`;
  const entries = await fetchRedditRss(url);
  return entries || [];
}

/**
 * Creates a Reddit collector for a single subreddit, fetching via RSS
 * (the only viable unauthenticated path since Reddit killed .json access
 * on May 30, 2026). Strategy unchanged from the JSON version: fetch
 * `new` (filtered client-side to last 7 days) and `top?t=week`, then
 * de-dupe the union by post fullname.
 */
export function createRedditCollector(
  subreddit: string,
  category: Category
): Collector {
  return {
    name: `reddit:${subreddit}`,
    category,
    async collect(): Promise<RawStory[]> {
      const newEntries = await fetchListing(subreddit, "new", "");
      const topEntries = await fetchListing(subreddit, "top", "t=week");

      const cutoff = Date.now() - SEVEN_DAYS_MS;
      const recentNew = newEntries.filter(
        (e) => new Date(e.publishedAt).getTime() >= cutoff
      );

      const byId = new Map<string, RedditRssEntry>();
      for (const entry of [...recentNew, ...topEntries]) {
        byId.set(entry.id, entry);
      }

      const stories = Array.from(byId.values()).map((e) =>
        toRawStory(e, subreddit, category)
      );

      logger.info("reddit_collector_done", {
        subreddit,
        newCount: recentNew.length,
        topCount: topEntries.length,
        uniqueCount: stories.length,
      });

      return stories;
    },
  };
}