/**
 * IMPORTANT: `Category` values below must exactly match the Postgres enum
 * created in schema.sql (Step 2). If your enum uses different labels
 * (e.g. "reddit_drama" instead of "drama"), rename here to match —
 * this is the single source of truth the rest of the app imports from.
 */
export type Category = "horror" | "drama" | "mystery" | "twist";

export type SourceType = "reddit" | "rss";

/**
 * Shape returned by every collector, BEFORE normalization/filtering/dedupe.
 * This is intentionally close to the raw source data — the pipeline's
 * normalize step (Step 4) is responsible for turning this into the
 * canonical `Story` type. Collectors should do minimal transformation:
 * fetch, map field names, done.
 */
export interface RawStory {
  /** Unique ID from the source (e.g. Reddit post id "t3_xxxxx"). Used for
   *  intra-collector dedupe (same post appearing in both new + top). */
  sourceId: string;
  source: SourceType;
  /** e.g. "nosleep" for Reddit, or a domain for RSS/future sources */
  sourceName: string;
  category: Category;
  title: string;
  author: string;
  url: string;
  content: string;
  createdAt: string; // ISO 8601
  score?: number;
  numComments?: number;
  /** Original payload, kept for debugging + reprocessing rejected stories
   *  without re-fetching from the source. */
  raw: unknown;
}

/**
 * Every source (Reddit subreddit, RSS feed, future JSON API) implements
 * this. The pipeline orchestrator only ever talks to this interface —
 * it has no idea whether a collector hits Reddit's JSON endpoint, parses
 * an RSS feed, or (later) scrapes with Playwright. Adding a new source
 * means writing one file that returns `RawStory[]`, nothing else changes.
 */
export interface Collector {
  /** Human-readable name for logging, e.g. "reddit:nosleep" */
  name: string;
  category: Category;
  collect(): Promise<RawStory[]>;
}
