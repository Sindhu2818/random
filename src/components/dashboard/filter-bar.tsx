"use client";

import React, { useTransition, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FilterBarProps {
  sources: string[];
  categories: string[];
}

export function FilterBar({ sources, categories }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local state for search text to avoid router lag on every keystroke
  const [searchVal, setSearchVal] = useState(searchParams.get("search") ?? "");

  // Update local state if URL changes
  useEffect(() => {
    setSearchVal(searchParams.get("search") ?? "");
  }, [searchParams]);

  // Read current filters from URL
  const currentStatus = searchParams.get("status") ?? "active";
  const currentCategory = searchParams.get("category") ?? "";
  const currentSource = searchParams.get("sourceName") ?? "";
  const currentMinQuality = searchParams.get("minQualityScore") ?? "";
  const currentDateFrom = searchParams.get("dateFrom") ?? "";
  const currentDateTo = searchParams.get("dateTo") ?? "";
  const currentSortBy = searchParams.get("sortBy") ?? "published_at";
  const currentSortOrder = searchParams.get("sortOrder") ?? "desc";

  // Combine sortBy and sortOrder for a simpler select input
  const currentSortValue = `${currentSortBy}:${currentSortOrder}`;

  function updateFilters(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    
    // Page should reset to 1 when filters change
    params.set("page", "1");

    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === "") {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateFilters({ search: searchVal });
  }

  function handleReset() {
    setSearchVal("");
    startTransition(() => {
      router.push(pathname); // Clear all search params
    });
  }

  return (
    <div className="flex flex-col gap-4 bg-card border border-border p-4 rounded-xl shadow-xs">
      {/* Top row: Status Tabs */}
      <div className="flex items-center justify-between border-b border-border pb-3 flex-wrap gap-3">
        <div className="flex bg-secondary p-0.5 rounded-lg border border-border">
          {[
            { id: "active", label: "Active Feed" },
            { id: "favorited", label: "Favorites" },
            { id: "archived", label: "Archived" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => updateFilters({ status: tab.id })}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                currentStatus === tab.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Pending state indicator */}
        {isPending && (
          <span className="text-xs text-muted-foreground animate-pulse flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping" />
            Loading stories...
          </span>
        )}
      </div>

      {/* Grid of filters */}
      <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Search */}
        <div className="relative col-span-1 sm:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search title, content, or author..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Category select */}
        <div>
          <select
            value={currentCategory}
            onChange={(e) => updateFilters({ category: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Source select */}
        <div>
          <select
            value={currentSource}
            onChange={(e) => updateFilters({ sourceName: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
          >
            <option value="">All Sources</option>
            {sources.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </div>

        {/* Quality select */}
        <div>
          <select
            value={currentMinQuality}
            onChange={(e) => updateFilters({ minQualityScore: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
          >
            <option value="">Any AI Score</option>
            <option value="50">Score 50+</option>
            <option value="60">Score 60+</option>
            <option value="70">Score 70+</option>
            <option value="80">Score 80+</option>
            <option value="90">Score 90+</option>
          </select>
        </div>

        {/* Sort Select */}
        <div>
          <select
            value={currentSortValue}
            onChange={(e) => {
              const [by, order] = e.target.value.split(":");
              updateFilters({ sortBy: by, sortOrder: order });
            }}
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
          >
            <option value="published_at:desc">Newest Published</option>
            <option value="published_at:asc">Oldest Published</option>
            <option value="quality_score:desc">Highest Quality</option>
            <option value="quality_score:asc">Lowest Quality</option>
            <option value="collected_at:desc">Newest Collected</option>
          </select>
        </div>
      </form>

      {/* Date Filters & Reset Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-border pt-3 gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5" /> Date Published:</span>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={currentDateFrom}
              onChange={(e) => updateFilters({ dateFrom: e.target.value })}
              className="px-2 py-1 bg-background border border-border rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
            />
            <span>to</span>
            <input
              type="date"
              value={currentDateTo}
              onChange={(e) => updateFilters({ dateTo: e.target.value })}
              className="px-2 py-1 bg-background border border-border rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
            />
          </div>
        </div>

        <div className="flex gap-2 self-end sm:self-auto">
          {/* Submit Search Button (if typing) */}
          {searchVal !== (searchParams.get("search") ?? "") && (
            <Button
              type="submit"
              onClick={handleSearchSubmit}
              size="sm"
              className="h-8 text-xs px-3"
            >
              Apply Search
            </Button>
          )}

          {/* Reset Filters */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="h-8 text-xs px-3 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
