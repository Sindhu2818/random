import React from "react";
import { queryStories, getDashboardStats, getFilterOptions } from "@/lib/supabase/story-queries";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { StoryGrid } from "@/components/dashboard/story-grid";
import { Pagination } from "@/components/dashboard/pagination";
import type { StoryCategory, StoryStatus } from "@/lib/types/story";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  // Await searchParams in Next.js 16
  const params = await searchParams;

  // Extract parameters with safe type casting
  const search = typeof params.search === "string" ? params.search : undefined;
  const category = typeof params.category === "string" ? (params.category as StoryCategory) : undefined;
  const sourceName = typeof params.sourceName === "string" ? params.sourceName : undefined;
  const status = typeof params.status === "string" ? (params.status as StoryStatus) : "active";
  const minQualityScore =
    typeof params.minQualityScore === "string" ? parseInt(params.minQualityScore, 10) : undefined;
  const dateFrom = typeof params.dateFrom === "string" ? params.dateFrom : undefined;
  const dateTo = typeof params.dateTo === "string" ? params.dateTo : undefined;
  
  const sortBy =
    typeof params.sortBy === "string"
      ? (params.sortBy as "published_at" | "quality_score" | "collected_at")
      : "published_at";
  const sortOrder =
    typeof params.sortOrder === "string" ? (params.sortOrder as "asc" | "desc") : "desc";

  const currentPage = typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const pageSize = 18; // Clean number for 3-column layouts

  // Parallel fetch on the server side for maximum speed
  const [
    { stories, total },
    stats,
    { sources, categories }
  ] = await Promise.all([
    queryStories({
      search,
      category,
      sourceName,
      status,
      minQualityScore,
      dateFrom,
      dateTo,
      sortBy,
      sortOrder,
      page: currentPage,
      pageSize,
    }),
    getDashboardStats(),
    getFilterOptions(),
  ]);

  return (
    <div className="flex-1 bg-background text-foreground">
      <div className="container mx-auto px-4 py-8 max-w-7xl flex flex-col gap-6">
        {/* Header section with aggregate statistics */}
        <DashboardHeader stats={stats} />

        {/* Interactive filtering controls */}
        <FilterBar sources={sources} categories={categories} />

        {/* Stories list rendering grid or loading skeletons */}
        <main className="mt-4">
          <StoryGrid stories={stories} />
        </main>

        {/* Footer controls for switching pages */}
        <Pagination
          totalCount={total}
          pageSize={pageSize}
          currentPage={currentPage}
        />

        {/* Footer info */}
        <footer className="mt-12 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Story Aggregator Dashboard. Powered by AI NLP classification pipeline.</p>
        </footer>
      </div>
    </div>
  );
}
