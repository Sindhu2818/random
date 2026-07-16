import Parser from "rss-parser";
import { logger } from "../utils/logger";

// Honest, descriptive UA — replace <contact> with your email or GitHub
// username. Generic/missing UAs get throttled much more aggressively.
const USER_AGENT =
  process.env.REDDIT_USER_AGENT ||
  "story-aggregator/1.0 (personal project; contact: <your-contact-here>)";

const MIN_INTERVAL_MS = 3500; // ~1 req/sec, sequential across ALL subreddits
const MAX_RETRIES = 2;

let lastRequestAt = 0;
let queue: Promise<void> = Promise.resolve();

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function throttle(): Promise<void> {
  const run = queue.then(async () => {
    const elapsed = Date.now() - lastRequestAt;
    if (elapsed < MIN_INTERVAL_MS) {
      await wait(MIN_INTERVAL_MS - elapsed);
    }
    lastRequestAt = Date.now();
  });
  queue = run.catch(() => undefined);
  return run;
}

const parser = new Parser();

export interface RedditRssEntry {
  id: string; // e.g. "t3_1uxsa46"
  title: string;
  author: string; // username, "/u/" prefix stripped
  link: string;
  contentHtml: string;
  publishedAt: string; // ISO timestamp
}

/**
 * Fetches a Reddit RSS feed (e.g. old.reddit.com/r/nosleep/new/.rss) with
 * global rate limiting and exponential backoff on 429s.
 *
 * Reddit killed unauthenticated .json access on May 30, 2026. This RSS
 * path is the replacement — it's still public and unauthenticated, but
 * unlike .json it does NOT include upvote score or comment count, so
 * those fields are no longer collected (see reddit-collector.ts).
 *
 * Returns null on unrecoverable failure — callers must treat null as
 * "this feed failed, skip it" and NOT throw.
 */
export async function fetchRedditRss(
  url: string,
  attempt = 1
): Promise<RedditRssEntry[] | null> {
  await throttle();

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });

    if (res.status === 429) {
      if (attempt > MAX_RETRIES) {
        logger.warn("reddit_rss_giveup_rate_limited", { url, attempt });
        return null;
      }
      const backoffMs = 2 ** attempt * 1000;
      logger.warn("reddit_rss_rate_limited_backing_off", { url, attempt, backoffMs });
      await wait(backoffMs);
      return fetchRedditRss(url, attempt + 1);
    }

    if (res.status === 403 || res.status === 451) {
      logger.error("reddit_rss_blocked", { url, status: res.status });
      return null;
    }

    if (!res.ok) {
      logger.error("reddit_rss_failed", { url, status: res.status });
      return null;
    }

    const xml = await res.text();
    const feed = await parser.parseString(xml);

    return (feed.items || []).map((item) => {
      // rss-parser normalizes most RSS/Atom fields, but Reddit's Atom
      // output and library versions vary on exactly which property the
      // <id> and <author><name> end up on — check the common fallbacks
      // defensively rather than assuming one shape.
      const raw = item as unknown as Record<string, unknown>;
      const rawId =
        (raw.id as string) || item.guid || item.link || `${item.title}-${item.pubDate}`;

      const rawAuthor = raw.author as unknown;
      const author =
        item.creator ||
        (typeof rawAuthor === "object" && rawAuthor !== null && "name" in rawAuthor
          ? String((rawAuthor as { name: unknown }).name)
          : typeof rawAuthor === "string"
          ? rawAuthor
          : "unknown");

      return {
        id: String(rawId),
        title: item.title || "",
        author: author.replace(/^\/u\//, ""),
        link: item.link || "",
        contentHtml: item.content || (raw["content:encoded"] as string) || item.contentSnippet || "",
        publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
      };
    });
  } catch (err) {
    logger.error("reddit_rss_fetch_exception", {
      url,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}