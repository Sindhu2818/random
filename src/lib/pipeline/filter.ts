import { NormalizedStory, RejectionReason } from "@/lib/types/story";
import { logger } from "@/lib/utils/logger";

export interface RejectedResult {
  story: NormalizedStory;
  reason: RejectionReason;
  detail: string;
}

export interface FilterResult {
  accepted: NormalizedStory[];
  rejected: RejectedResult[];
}

/**
 * Filters a list of NormalizedStory objects, separating them into accepted and rejected lists
 * based on content and title heuristics.
 */
export function filterStories(stories: NormalizedStory[]): FilterResult {
  const accepted: NormalizedStory[] = [];
  const rejected: RejectedResult[] = [];

  for (const story of stories) {
    try {
      const contentLower = story.content.toLowerCase().trim();
      const titleLower = story.title.toLowerCase().trim();

      // 1. Check for empty content
      if (!story.content.trim()) {
        rejected.push({
          story,
          reason: "empty",
          detail: "Story content is empty after normalization.",
        });
        continue;
      }

      // 2. Check for deleted status
      if (contentLower === "[deleted]" || titleLower === "[deleted]") {
        rejected.push({
          story,
          reason: "deleted",
          detail: "Story was deleted by the user.",
        });
        continue;
      }

      // 3. Check for removed status
      if (contentLower === "[removed]" || titleLower === "[removed]") {
        rejected.push({
          story,
          reason: "removed",
          detail: "Story was removed by moderators.",
        });
        continue;
      }

      // 4. Check word count (too short)
      const wordCount = story.content.trim().split(/\s+/).filter(Boolean).length;
      if (wordCount < 100) {
        rejected.push({
          story,
          reason: "too_short",
          detail: `Story is too short (${wordCount} words). Minimum required is 100 words.`,
        });
        continue;
      }

      // 5. Check if it's a part of a series without context (i.e. Part 2 or later)
      // Matches "part 2", "pt. 3", "chapter 4", "ch 2", "episode 5" etc.
      // But allows "part 1" or "pt 1".
      const partRegex = /\b(?:part|pt|ch|chapter|episode)\.?\s*([2-9]|\d{2,})\b/i;
      const partMatch = story.title.match(partRegex);
      if (partMatch) {
        rejected.push({
          story,
          reason: "part_without_context",
          detail: `Title indicates this is a multi-part series starting after part 1: "${partMatch[0]}".`,
        });
        continue;
      }

      // Also check for "update" or "update #2" etc. in title
      if (titleLower.includes("update") && (titleLower.includes("part") || titleLower.match(/\d/))) {
        rejected.push({
          story,
          reason: "part_without_context",
          detail: "Title indicates this is an update post for a series.",
        });
        continue;
      }

      // 6. Check if incomplete
      // An incomplete story might end with "to be continued", "tbc", "part 2 soon", etc.
      // Or it might end with a trailing ellipses and not have standard end-punctuation.
      const incompletePhrases = [
        "to be continued",
        "tbc",
        "stay tuned",
        "part 2 is",
        "link to part 2",
        "more to come",
        "next part",
      ];
      const endsIncompletePhrase = incompletePhrases.some(phrase => 
        contentLower.endsWith(phrase) || contentLower.slice(-50).includes(phrase)
      );

      const trimmedContent = story.content.trim();
      const lastChar = trimmedContent.slice(-1);
      const endsWithSentencePunctuation = /[.!?)"'’”]/.test(lastChar);

      if (endsIncompletePhrase) {
        rejected.push({
          story,
          reason: "incomplete",
          detail: "Story ends with an incomplete story marker or call to action for the next part.",
        });
        continue;
      }

      if (!endsWithSentencePunctuation && trimmedContent.length > 0) {
        rejected.push({
          story,
          reason: "incomplete",
          detail: `Story content does not end with standard sentence-ending punctuation. Ends with: "${lastChar}"`,
        });
        continue;
      }

      // 7. Check for likely AI spam / Promotional spam
      // Lots of links, repetitive texts, or typical marketing/SEO spam templates
      const urlCount = (story.content.match(/https?:\/\/[^\s]+/g) || []).length;
      const promotionPhrases = [
        "buy now",
        "click here",
        "discount code",
        "affiliate link",
        "subscribe to my channel",
        "my youtube channel",
        "support my patreon",
        "patreon.com/",
        "sponsored by",
      ];
      
      const containsPromo = promotionPhrases.some(phrase => contentLower.includes(phrase));
      const hasExcessiveLinks = urlCount > 4;

      if (containsPromo || hasExcessiveLinks) {
        rejected.push({
          story,
          reason: "likely_ai_spam",
          detail: containsPromo 
            ? "Story contains marketing/promotional keyphrases." 
            : `Story contains excessive URLs (${urlCount} links).`,
        });
        continue;
      }

      // If it passes all, add to accepted
      accepted.push(story);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error("Error filtering story, default rejecting", {
        title: story.title,
        url: story.url,
        error: err.message,
      });
      rejected.push({
        story,
        reason: "empty",
        detail: `Error during filter processing: ${err.message}`,
      });
    }
  }

  return { accepted, rejected };
}
