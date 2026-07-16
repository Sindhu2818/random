/**
 * Hand-written to match schema.sql exactly.
 * Standard non-recursive structure ensuring TypeScript compiles without resolver failures.
 * Explicitly includes empty Relationships arrays to satisfy the local SDK generic type constraints.
 */

export type StoryCategoryDB = "horror" | "drama" | "mystery" | "twist";
export type StorySourceDB = "reddit" | "rss";
export type StoryStatusDB = "active" | "favorited" | "archived";
export type RunStatusDB = "running" | "completed" | "failed";

export interface Database {
  public: {
    Tables: {
      stories: {
        Row: {
          id: string;
          title: string;
          author: string | null;
          content: string;
          url: string;
          source: StorySourceDB;
          source_name: string;
          normalized_title: string;
          content_hash: string;
          original_score: number;
          published_at: string;
          reading_time_minutes: number;
          category: StoryCategoryDB;
          tags: string[];
          quality_score: number | null;
          horror_score: number | null;
          mystery_score: number | null;
          drama_score: number | null;
          twist_score: number | null;
          emotional_score: number | null;
          ending_strength: number | null;
          originality_score: number | null;
          engagement_prediction: number | null;
          ai_summary: string | null;
          ai_hook: string | null;
          ai_suggested_category: StoryCategoryDB | null;
          ai_keywords: string[];
          ai_provider: string | null;
          status: StoryStatusDB;
          collected_at: string;
          analyzed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          author?: string | null;
          content: string;
          url: string;
          source: StorySourceDB;
          source_name: string;
          normalized_title: string;
          content_hash: string;
          original_score?: number;
          published_at: string;
          reading_time_minutes: number;
          category: StoryCategoryDB;
          tags?: string[];
          quality_score?: number | null;
          horror_score?: number | null;
          mystery_score?: number | null;
          drama_score?: number | null;
          twist_score?: number | null;
          emotional_score?: number | null;
          ending_strength?: number | null;
          originality_score?: number | null;
          engagement_prediction?: number | null;
          ai_summary?: string | null;
          ai_hook?: string | null;
          ai_suggested_category?: StoryCategoryDB | null;
          ai_keywords?: string[];
          ai_provider?: string | null;
          status?: StoryStatusDB;
          collected_at?: string;
          analyzed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          author?: string | null;
          content?: string;
          url?: string;
          source?: StorySourceDB;
          source_name?: string;
          normalized_title?: string;
          content_hash?: string;
          original_score?: number;
          published_at?: string;
          reading_time_minutes?: number;
          category?: StoryCategoryDB;
          tags?: string[];
          quality_score?: number | null;
          horror_score?: number | null;
          mystery_score?: number | null;
          drama_score?: number | null;
          twist_score?: number | null;
          emotional_score?: number | null;
          ending_strength?: number | null;
          originality_score?: number | null;
          engagement_prediction?: number | null;
          ai_summary?: string | null;
          ai_hook?: string | null;
          ai_suggested_category?: StoryCategoryDB | null;
          ai_keywords?: string[];
          ai_provider?: string | null;
          status?: StoryStatusDB;
          collected_at?: string;
          analyzed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rejected_stories: {
        Row: {
          id: string;
          title: string | null;
          url: string | null;
          source: StorySourceDB;
          source_name: string;
          rejection_reason: string;
          rejection_detail: string | null;
          raw_data: Record<string, unknown>;
          rejected_at: string;
        };
        Insert: {
          id?: string;
          title?: string | null;
          url?: string | null;
          source: StorySourceDB;
          source_name: string;
          rejection_reason: string;
          rejection_detail?: string | null;
          raw_data: Record<string, unknown>;
          rejected_at?: string;
        };
        Update: {
          id?: string;
          title?: string | null;
          url?: string | null;
          source?: StorySourceDB;
          source_name?: string;
          rejection_reason?: string;
          rejection_detail?: string | null;
          raw_data?: Record<string, unknown>;
          rejected_at?: string;
        };
        Relationships: [];
      };
      collection_runs: {
        Row: {
          id: string;
          status: RunStatusDB;
          started_at: string;
          completed_at: string | null;
          sources_attempted: string[];
          sources_failed: string[];
          stories_collected: number;
          stories_rejected: number;
          stories_duplicate: number;
          stories_analyzed: number;
          stories_stored: number;
          errors: unknown[];
          created_at: string;
        };
        Insert: {
          id?: string;
          status?: RunStatusDB;
          started_at?: string;
          completed_at?: string | null;
          sources_attempted?: string[];
          sources_failed?: string[];
          stories_collected?: number;
          stories_rejected?: number;
          stories_duplicate?: number;
          stories_analyzed?: number;
          stories_stored?: number;
          errors?: unknown[];
          created_at?: string;
        };
        Update: {
          id?: string;
          status?: RunStatusDB;
          started_at?: string;
          completed_at?: string | null;
          sources_attempted?: string[];
          sources_failed?: string[];
          stories_collected?: number;
          stories_rejected?: number;
          stories_duplicate?: number;
          stories_analyzed?: number;
          stories_stored?: number;
          errors?: unknown[];
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
