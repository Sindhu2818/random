import { fetchRedditJson } from "./reddit-fetch";
import { cleanStoryContent } from "../utils/text";
import { logger } from "../utils/logger";
import type { Category, Collector, RawStory } from "./types";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// --- Minimal typing for the slice of Reddit's listing JSON we actually use ---
interface RedditPostData {
  id: string;
  name: string; // "t3_xxxxx" — the fullname, used as sourceId
  title: string;
  author: string;
  selftext: string;
  selftext_html: string | null;
  permalink: string;
  url: string;
  created_utc: number;
  score: number;
  num_comments: number;
  removed_by_category: string | null;
  is_self: boolean;
  stickied: boolean;
  over_18: boolean;
}

interface RedditListing {
  data: {
    children: Array<{ data: RedditPostData }>;
  };
}

function toRawStory(
  post: RedditPostData,
  subreddit: string,
  category: Category
): RawStory {
  return {
    sourceId: post.name,
    source: "reddit",
    sourceName: subreddit,
    category,
    title: post.title,
    author: post.author,
    url: `https://www.reddit.com${post.permalink}`,
    content: cleanStoryContent(post.selftext || ""),
    createdAt: new Date(post.created_utc * 1000).toISOString(),
    score: post.score,
    numComments: post.num_comments,
    raw: post,
  };
}

/**
 * Fetches one listing endpoint and returns raw post data. Filtering
 * (removed/deleted/stickied/non-text) happens in the pipeline's filter
 * stage, NOT here — collectors stay dumb on purpose so filter logic lives
 * in exactly one place and is easy to test/adjust without touching every
 * collector.
 */
async function fetchListing(
  subreddit: string,
  listing: "new" | "top",
  params: string
): Promise<RedditPostData[]> {
  const url = `https://www.reddit.com/r/${subreddit}/${listing}.json?${params}`;
  const json = await fetchRedditJson<RedditListing>(url);
  if (!json) return [];
  return json.data.children.map((c) => c.data);
}

/**
 * Creates a Reddit collector for a single subreddit.
 *
 * Strategy (per the "past week, new + top" decision): fetch `new` (up to
 * 100, filtered client-side to last 7 days since Reddit doesn't time-bound
 * that listing) and `top?t=week` (already time-bounded by Reddit), then
 * de-dupe the union by post fullname before returning — a post ranking
 * highly can appear in both listings.
 */
export function createRedditCollector(
  subreddit: string,
  category: Category
): Collector {
  return {
    name: `reddit:${subreddit}`,
    category,
    async collect(): Promise<RawStory[]> {
      const [newPosts, topPosts] = await Promise.all([
        fetchListing(subreddit, "new", "limit=100"),
        fetchListing(subreddit, "top", "t=week&limit=100"),
      ]);

      const cutoff = Date.now() - SEVEN_DAYS_MS;
      const recentNew = newPosts.filter(
        (p) => p.created_utc * 1000 >= cutoff
      );

      const byId = new Map<string, RedditPostData>();
      for (const post of [...recentNew, ...topPosts]) {
        byId.set(post.name, post);
      }

      const stories = Array.from(byId.values()).map((p) =>
        toRawStory(p, subreddit, category)
      );

      logger.info("reddit_collector_done", {
        subreddit,
        newCount: recentNew.length,
        topCount: topPosts.length,
        uniqueCount: stories.length,
      });

      return stories;
    },
  };
}
