import { createRedditCollector } from "./reddit-collector";
import { createRssCollector } from "./rss-collector";
import type { Collector } from "./types";

/**
 * SINGLE SOURCE OF TRUTH for what gets collected.
 *
 * To add a new subreddit: add one line to the relevant array below.
 * To add a wholly new source type later (e.g. a JSON API): write a
 * `create<X>Collector()` factory next to reddit/rss-collector.ts
 * implementing the `Collector` interface, then add it here. Nothing
 * else in the app needs to change — the pipeline just iterates
 * `getAllCollectors()`.
 */

const HORROR_SUBREDDITS = [
  "nosleep",
  "shortscarystories",
  "libraryofshadows",
  "creepypasta",
];

const DRAMA_SUBREDDITS = [
  "BestofRedditorUpdates",
  "AITAH",
  "AmItheAsshole",
  "TrueOffMyChest",
  "relationship_advice",
];

const MYSTERY_SUBREDDITS = [
  "UnresolvedMysteries",
  "RBI",
  "WithoutATrace",
  "TrueCrimeDiscussion",
];

const TWIST_SUBREDDITS = ["shortstories", "WritingPrompts"];
// Note: libraryofshadows is intentionally counted once, under horror above,
// even though it's listed under both categories in the source spec — a
// subreddit can only feed one category per collector instance. If you want
// posts from it split across both categories, that's a categorization-time
// decision for the AI analyzer (suggested_category), not a collection-time
// duplication.

export function getAllCollectors(): Collector[] {
  const collectors: Collector[] = [];

  for (const sub of HORROR_SUBREDDITS) {
    collectors.push(createRedditCollector(sub, "horror"));
  }
  for (const sub of DRAMA_SUBREDDITS) {
    collectors.push(createRedditCollector(sub, "drama"));
  }
  for (const sub of MYSTERY_SUBREDDITS) {
    collectors.push(createRedditCollector(sub, "mystery"));
  }
  for (const sub of TWIST_SUBREDDITS) {
    collectors.push(createRedditCollector(sub, "twist"));
  }

  // Example RSS source (Reddit's own RSS as a documented fallback path —
  // not active by default, uncomment if the JSON endpoints get blocked
  // for r/shortstories specifically):
  // collectors.push(
  //   createRssCollector(
  //     "https://www.reddit.com/r/shortstories/.rss",
  //     "shortstories-rss",
  //     "twist"
  //   )
  // );

  return collectors;
}
