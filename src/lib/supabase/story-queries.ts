import { supabaseServer } from "./server";
import { mapStoryRow } from "./mappers";
import type { Story, StoryQueryParams, StoryStatus, StoryCategory } from "@/lib/types/story";

export interface DashboardStats {
  totalCount: number;
  activeCount: number;
  favoritedCount: number;
  archivedCount: number;
  lastRunTimestamp: string | null;
}

/**
 * Query stories with filtering, sorting, and pagination.
 */
export async function queryStories(params: StoryQueryParams): Promise<{ stories: Story[]; total: number }> {
  const supabase = supabaseServer();
  
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("stories")
    .select("*", { count: "exact" });

  // Search filter (searches title, author, or content)
  if (params.search && params.search.trim() !== "") {
    const searchVal = params.search.trim();
    query = query.or(`title.ilike.%${searchVal}%,author.ilike.%${searchVal}%,content.ilike.%${searchVal}%`);
  }

  // Category filter
  if (params.category) {
    query = query.eq("category", params.category);
  }

  // Source Name filter
  if (params.sourceName) {
    query = query.eq("source_name", params.sourceName);
  }

  // Status filter
  if (params.status) {
    query = query.eq("status", params.status);
  }

  // Minimum Quality Score filter
  if (params.minQualityScore !== undefined && params.minQualityScore !== null) {
    query = query.gte("quality_score", params.minQualityScore);
  }

  // Date filters
  if (params.dateFrom) {
    query = query.gte("published_at", params.dateFrom);
  }
  if (params.dateTo) {
    query = query.lte("published_at", params.dateTo);
  }

  // Sort
  const sortBy = params.sortBy ?? "published_at";
  const sortOrder = params.sortOrder ?? "desc";
  query = query.order(sortBy, { ascending: sortOrder === "asc" });

  // Pagination
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("Error fetching stories:", error);
    return { stories: [], total: 0 };
  }

  const stories = (data || []).map(mapStoryRow);
  return {
    stories,
    total: count ?? 0,
  };
}

/**
 * Retrieve a single story by ID.
 */
export async function getStoryById(id: string): Promise<Story | null> {
  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("stories")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    if (error && error.code !== "PGRST116") {
      console.error(`Error fetching story ${id}:`, error);
    }
    return null;
  }

  return mapStoryRow(data);
}

/**
 * Update the status of a story.
 */
export async function updateStoryStatus(id: string, status: StoryStatus): Promise<Story | null> {
  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("stories")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    console.error(`Error updating story status for ${id}:`, error);
    return null;
  }

  return mapStoryRow(data);
}

/**
 * Get options for filters, such as distinct sources and categories.
 */
export async function getFilterOptions(): Promise<{ sources: string[]; categories: StoryCategory[] }> {
  const supabase = supabaseServer();

  // Fetch unique source names
  const { data: sourcesData, error: sourcesError } = await supabase
    .from("stories")
    .select("source_name");

  if (sourcesError) {
    console.error("Error fetching distinct sources:", sourcesError);
  }

  const sources = Array.from(
    new Set((sourcesData || []).map((row) => row.source_name))
  ).sort();

  const categories: StoryCategory[] = ["horror", "drama", "mystery", "twist"];

  return {
    sources,
    categories,
  };
}

/**
 * Get general dashboard statistics and the last ingestion run timestamp.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = supabaseServer();

  const [
    { count: totalCount },
    { count: activeCount },
    { count: favoritedCount },
    { count: archivedCount },
    { data: lastRunData }
  ] = await Promise.all([
    supabase.from("stories").select("*", { count: "exact", head: true }),
    supabase.from("stories").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("stories").select("*", { count: "exact", head: true }).eq("status", "favorited"),
    supabase.from("stories").select("*", { count: "exact", head: true }).eq("status", "archived"),
    supabase
      .from("collection_runs")
      .select("completed_at")
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    totalCount: totalCount ?? 0,
    activeCount: activeCount ?? 0,
    favoritedCount: favoritedCount ?? 0,
    archivedCount: archivedCount ?? 0,
    lastRunTimestamp: lastRunData?.completed_at ?? null,
  };
}
