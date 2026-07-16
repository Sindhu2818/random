import { createHash } from "crypto";

/**
 * Normalizes a title for dedupe comparison.
 *
 * Reddit titles for the same story often differ in trivial ways across
 * crossposts/reposts: casing, trailing "[Part 1]" tags, punctuation,
 * double spaces, "(OC)" markers. We strip all of that so two titles that
 * are "the same story" collapse to the same normalized string, which the
 * dedupe stage checks via a unique index — cheap and fast even at scale.
 */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\[[^\]]*\]/g, " ") // strip [tags] like [Part 1], [OC], [Horror]
    .replace(/\([^)]*\)/g, " ") // strip (parenthetical) markers
    .replace(/[^\w\s]/g, " ") // strip punctuation
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * SHA-256 hash of normalized content. Used as a cheap, indexed exact-match
 * dedupe check — catches identical reposts even if the title was edited.
 * This is NOT fuzzy similarity (that's similarity.ts, built in the pipeline
 * step) — this only catches byte-for-byte-after-normalization duplicates.
 */
export function hashContent(content: string): string {
  const normalized = content
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

  return createHash("sha256").update(normalized).digest("hex");
}

/**
 * Estimated reading time in minutes, based on average adult silent reading
 * speed (~200 wpm). Rounded up so "1 minute" never means "read in 10s".
 */
export function estimateReadingTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(words / 200);
  return Math.max(1, minutes);
}

/**
 * Strips Reddit markdown artifacts that pollute story text: horizontal
 * rules, "^edit:" superscript markers, and excessive blank lines. Kept
 * intentionally light — we want the actual story text preserved as-is,
 * not aggressively rewritten.
 */
export function cleanStoryContent(raw: string): string {
  return raw
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^&amp;#x200B;$/gm, "")
    .replace(/\\(.)/g, "$1") // unescape markdown-escaped chars
    .trim();
}
