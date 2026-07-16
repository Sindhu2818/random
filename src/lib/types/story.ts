/**
 * Canonical types for the story pipeline.
 * These mirror the Supabase schema in schema.sql exactly — if you change
 * one, change the other, and update the Zod schemas in lib/validation.ts.
 */

export type StoryCategory = "horror" | "drama" | "mystery" | "twist";

export type StorySource = "reddit" | "rss";

export type StoryStatus = "active" | "favorited" | "archived";

export type RunStatus = "running" | "completed" | "failed";

/**
 * The raw shape a Collector produces, before normalization.
 * Deliberately loose — every source shape is different, and normalize.ts
 * is responsible for turning this into a NormalizedStory.
 */
export interface RawStory {
  title: string;
  author: string | null;
  content: string;
  url: string;
  sourceName: string; // e.g. "r/nosleep"
  originalScore: number;
  publishedAt: Date;
  /** Anything else the collector wants to pass through for debugging. */
  raw: Record<string, unknown>;
}

/**
 * After normalize.ts processes a RawStory — ready for filter/dedupe.
 */
export interface NormalizedStory {
  title: string;
  author: string | null;
  content: string;
  url: string;
  source: StorySource;
  sourceName: string;
  normalizedTitle: string;
  contentHash: string;
  originalScore: number;
  publishedAt: Date;
  readingTimeMinutes: number;
  category: StoryCategory;
  tags: string[];
  raw: Record<string, unknown>;
}

/**
 * Structured output from the AI analysis stage.
 * Matches the JSON schema we prompt Grok/OpenAI/Gemini to return —
 * see lib/validation.ts for the Zod schema that validates this at runtime.
 */
export interface AIAnalysisResult {
  qualityScore: number;
  horrorScore: number;
  mysteryScore: number;
  dramaScore: number;
  twistScore: number;
  emotionalScore: number;
  endingStrength: number;
  originalityScore: number;
  engagementPrediction: number;
  summary: string;
  hook: string;
  suggestedCategory: StoryCategory;
  keywords: string[];
}

/**
 * A story as stored in and read from the `stories` table.
 */
export interface Story {
  id: string;
  title: string;
  author: string | null;
  content: string;
  url: string;
  source: StorySource;
  sourceName: string;
  normalizedTitle: string;
  contentHash: string;
  originalScore: number;
  publishedAt: string; // ISO string over the wire
  readingTimeMinutes: number;
  category: StoryCategory;
  tags: string[];

  // AI analysis — nullable until the analyze stage runs
  qualityScore: number | null;
  horrorScore: number | null;
  mysteryScore: number | null;
  dramaScore: number | null;
  twistScore: number | null;
  emotionalScore: number | null;
  endingStrength: number | null;
  originalityScore: number | null;
  engagementPrediction: number | null;
  aiSummary: string | null;
  aiHook: string | null;
  aiSuggestedCategory: StoryCategory | null;
  aiKeywords: string[];
  aiProvider: string | null;

  status: StoryStatus;

  collectedAt: string;
  analyzedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RejectedStory {
  id: string;
  title: string | null;
  url: string | null;
  source: StorySource;
  sourceName: string;
  rejectionReason: RejectionReason;
  rejectionDetail: string | null;
  rawData: Record<string, unknown>;
  rejectedAt: string;
}

export type RejectionReason =
  | "deleted"
  | "removed"
  | "duplicate_url"
  | "duplicate_title"
  | "duplicate_content"
  | "empty"
  | "too_short"
  | "incomplete"
  | "part_without_context"
  | "likely_ai_spam"
  | "analysis_failed";

export interface CollectionRun {
  id: string;
  status: RunStatus;
  startedAt: string;
  completedAt: string | null;
  sourcesAttempted: string[];
  sourcesFailed: string[];
  storiesCollected: number;
  storiesRejected: number;
  storiesDuplicate: number;
  storiesAnalyzed: number;
  storiesStored: number;
  errors: PipelineError[];
  createdAt: string;
}

export interface PipelineError {
  stage: "collect" | "normalize" | "filter" | "dedupe" | "analyze" | "store";
  source?: string;
  message: string;
  timestamp: string;
}

/** Filter params accepted by the dashboard's story query. */
export interface StoryQueryParams {
  search?: string;
  category?: StoryCategory;
  sourceName?: string;
  status?: StoryStatus;
  minQualityScore?: number;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "published_at" | "quality_score" | "collected_at";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}
