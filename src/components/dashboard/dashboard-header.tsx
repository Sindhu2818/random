import { PipelineControls } from "./pipeline-controls";
import React from "react";
import { BookOpen, Heart, Archive, Clock, Layers } from "lucide-react";

interface DashboardHeaderProps {
  stats: {
    totalCount: number;
    activeCount: number;
    favoritedCount: number;
    archivedCount: number;
    lastRunTimestamp: string | null;
  };
}

export function DashboardHeader({ stats }: DashboardHeaderProps) {
  const formattedLastRun = stats.lastRunTimestamp
    ? new Date(stats.lastRunTimestamp).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Never";

  return (
    <div className="flex flex-col gap-6 border-b border-border pb-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Story Aggregator
          </h1>
          <p className="text-muted-foreground text-sm mt-1 sm:text-base">
            Curated feed of horror, drama, mystery, and twist stories analyzed by AI.
          </p>
        </div>
        
        <div className="flex flex-col items-start gap-2 md:items-end">
          {stats.lastRunTimestamp && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-xs font-medium self-start md:self-auto border border-border shadow-xs">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Last collected: <strong className="text-foreground">{formattedLastRun}</strong></span>
            </div>
          )}
          <PipelineControls />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Active Stories Card */}
        <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-xs transition-colors hover:bg-muted/30">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Active Feed</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-bold mt-2 text-foreground tracking-tight">
            {stats.activeCount}
          </span>
        </div>

        {/* Favorited Card */}
        <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-xs transition-colors hover:bg-muted/30">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Favorited</span>
            <Heart className="w-4 h-4 fill-red-500 text-red-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-bold mt-2 text-foreground tracking-tight">
            {stats.favoritedCount}
          </span>
        </div>

        {/* Archived Card */}
        <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-xs transition-colors hover:bg-muted/30">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Archived</span>
            <Archive className="w-4 h-4 text-yellow-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-bold mt-2 text-foreground tracking-tight">
            {stats.archivedCount}
          </span>
        </div>

        {/* Total Stories Card */}
        <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-xs transition-colors hover:bg-muted/30">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Total Indexed</span>
            <BookOpen className="w-4 h-4 text-purple-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-bold mt-2 text-foreground tracking-tight">
            {stats.totalCount}
          </span>
        </div>
      </div>
    </div>
  );
}
