import type { Database } from "./database.types";
import type { Story, RejectedStory, CollectionRun, RejectionReason } from "@/lib/types/story";

type StoryRow = Database["public"]["Tables"]["stories"]["Row"];
type RejectedStoryRow = Database["public"]["Tables"]["rejected_stories"]["Row"];
type CollectionRunRow = Database["public"]["Tables"]["collection_runs"]["Row"];

export function mapStoryRow(row: StoryRow): Story {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    content: row.content,
    url: row.url,
    source: row.source,
    sourceName: row.source_name,
    normalizedTitle: row.normalized_title,
    contentHash: row.content_hash,
    originalScore: row.original_score,
    publishedAt: row.published_at,
    readingTimeMinutes: row.reading_time_minutes,
    category: row.category,
    tags: row.tags,
    qualityScore: row.quality_score,
    horrorScore: row.horror_score,
    mysteryScore: row.mystery_score,
    dramaScore: row.drama_score,
    twistScore: row.twist_score,
    emotionalScore: row.emotional_score,
    endingStrength: row.ending_strength,
    originalityScore: row.originality_score,
    engagementPrediction: row.engagement_prediction,
    aiSummary: row.ai_summary,
    aiHook: row.ai_hook,
    aiSuggestedCategory: row.ai_suggested_category,
    aiKeywords: row.ai_keywords,
    aiProvider: row.ai_provider,
    status: row.status,
    collectedAt: row.collected_at,
    analyzedAt: row.analyzed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRejectedStoryRow(row: RejectedStoryRow): RejectedStory {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    source: row.source,
    sourceName: row.source_name,
    rejectionReason: row.rejection_reason as RejectionReason,
    rejectionDetail: row.rejection_detail,
    rawData: row.raw_data,
    rejectedAt: row.rejected_at,
  };
}

export function mapCollectionRunRow(row: CollectionRunRow): CollectionRun {
  return {
    id: row.id,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    sourcesAttempted: row.sources_attempted,
    sourcesFailed: row.sources_failed,
    storiesCollected: row.stories_collected,
    storiesRejected: row.stories_rejected,
    storiesDuplicate: row.stories_duplicate,
    storiesAnalyzed: row.stories_analyzed,
    storiesStored: row.stories_stored,
    errors: row.errors as CollectionRun["errors"],
    createdAt: row.created_at,
  };
}
