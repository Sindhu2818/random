import { logger } from "../utils/logger";

// Honest, descriptive UA — replace <contact> with your email or GitHub
// username. Generic/missing UAs get throttled much more aggressively.
const USER_AGENT =
  process.env.REDDIT_USER_AGENT ||
  "story-aggregator/1.0 (personal project; contact: <your-contact-here>)";

const MIN_INTERVAL_MS = 1100; // ~1 req/sec, sequential across ALL subreddits
const MAX_RETRIES = 4;

let lastRequestAt = 0;
// A single module-level promise chain enforces sequential requests even
// when multiple collectors fire concurrently (e.g. Promise.allSettled over
// 16 subreddits) — without this, "1 req/sec" would only hold per-collector,
// not globally, and we'd still hammer Reddit.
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

/**
 * Fetches a Reddit public JSON endpoint (e.g. .../r/nosleep/new.json)
 * with global rate limiting and exponential backoff on 429s.
 *
 * Returns null on unrecoverable failure — callers must treat null as
 * "this subreddit's fetch failed, skip it" and NOT throw, per the
 * requirement that one source failing never stops the whole pipeline run.
 */
export async function fetchRedditJson<T = unknown>(
  url: string,
  attempt = 1
): Promise<T | null> {
  await throttle();

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      // Reddit occasionally hangs rather than erroring; bail after 15s.
      signal: AbortSignal.timeout(15_000),
    });

    if (res.status === 429) {
      if (attempt > MAX_RETRIES) {
        logger.warn("reddit_fetch_giveup_rate_limited", { url, attempt });
        return null;
      }
      const backoffMs = 2 ** attempt * 1000;
      logger.warn("reddit_rate_limited_backing_off", { url, attempt, backoffMs });
      await wait(backoffMs);
      return fetchRedditJson<T>(url, attempt + 1);
    }

    if (res.status === 403 || res.status === 451) {
      // Blocked outright — retrying won't help, this needs the RSS
      // fallback discussed in Step 1, not more attempts.
      logger.error("reddit_fetch_blocked", { url, status: res.status });
      return null;
    }

    if (!res.ok) {
      logger.error("reddit_fetch_failed", { url, status: res.status });
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    logger.error("reddit_fetch_exception", {
      url,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
