"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Archive, Clock, ArrowRight, Star, ExternalLink } from "lucide-react";
import { Story, StoryStatus } from "@/lib/types/story";
import { Button } from "@/components/ui/button";

interface StoryCardProps {
  story: Story;
}

export function StoryCard({ story }: StoryCardProps) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);

  // Category badge styles
  const categoryConfig = {
    horror: "bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 border-red-200/50 dark:border-red-900/30",
    drama: "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border-blue-200/50 dark:border-blue-900/30",
    mystery: "bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 border-purple-200/50 dark:border-purple-900/30",
    twist: "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200/50 dark:border-amber-900/30",
  };

  const currentCategory = story.category || "drama";
  const categoryBadgeClass = categoryConfig[currentCategory] || categoryConfig.drama;

  // Quality score color
  const getQualityColor = (score: number | null) => {
    if (!score) return "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400";
    if (score >= 80) return "bg-emerald-50 text-emerald-700 border-emerald-200/30 dark:bg-emerald-950/20 dark:text-emerald-400";
    if (score >= 65) return "bg-yellow-50 text-yellow-700 border-yellow-200/30 dark:bg-yellow-950/20 dark:text-yellow-400";
    return "bg-neutral-50 text-neutral-700 border-neutral-200/30 dark:bg-neutral-900/20 dark:text-neutral-400";
  };

  // Date formatting
  const formattedDate = new Date(story.publishedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  async function handleStatusChange(newStatus: StoryStatus) {
    if (isUpdating) return;
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/stories/${story.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        router.refresh();
      } else {
        console.error("Failed to update status");
      }
    } catch (err) {
      console.error("Error updating story status:", err);
    } finally {
      setIsUpdating(false);
    }
  }

  // Determine what preview text to display (AI hook if available, otherwise truncate content)
  const previewText = story.aiHook 
    ? story.aiHook 
    : story.content.length > 180 
      ? `${story.content.substring(0, 180).trim()}...` 
      : story.content;

  return (
    <div className="flex flex-col bg-card border border-border rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-muted-foreground/30 transition-all group duration-200 h-full">
      {/* Card Header Info */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Category Badge */}
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${categoryBadgeClass}`}>
            {story.category.charAt(0).toUpperCase() + story.category.slice(1)}
          </span>

          {/* AI Quality Score */}
          {story.qualityScore !== null && (
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${getQualityColor(story.qualityScore)}`}>
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>AI Quality: {story.qualityScore}</span>
            </div>
          )}
        </div>

        {/* Title */}
        <div className="flex-1">
          <Link href={`/story/${story.id}`} className="group-hover:text-primary transition-colors">
            <h3 className="text-lg font-bold leading-snug text-foreground group-hover:underline">
              {story.title}
            </h3>
          </Link>

          {/* Author and Source info */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5 flex-wrap">
            <span>By {story.author || "anonymous"}</span>
            <span>•</span>
            <span className="font-medium text-foreground">{story.sourceName}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {story.readingTimeMinutes} min
            </span>
          </div>

          {/* AI Hook / Description Preview */}
          <p className="text-muted-foreground text-sm mt-3 line-clamp-3 leading-relaxed">
            {previewText}
          </p>
        </div>

        {/* AI suggested categories / keywords badges if present */}
        {story.tags && story.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {story.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[10px] bg-secondary text-secondary-foreground px-2 py-0.5 rounded-md"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Card Footer Actions */}
      <div className="px-5 py-3 border-t border-border bg-muted/20 flex items-center justify-between gap-2 mt-auto">
        <span className="text-xs text-muted-foreground">{formattedDate}</span>

        <div className="flex items-center gap-1">
          {/* Favorite Toggle Button */}
          {story.status === "favorited" ? (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => handleStatusChange("active")}
              disabled={isUpdating}
              title="Remove from favorites"
              className="text-red-500 hover:text-red-600 bg-red-50/50 dark:bg-red-950/20"
            >
              <Heart className="w-4 h-4 fill-current" />
            </Button>
          ) : (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => handleStatusChange("favorited")}
              disabled={isUpdating}
              title="Add to favorites"
              className="text-muted-foreground hover:text-red-500"
            >
              <Heart className="w-4 h-4" />
            </Button>
          )}

          {/* Archive Toggle Button */}
          {story.status === "archived" ? (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => handleStatusChange("active")}
              disabled={isUpdating}
              title="Restore from archive"
              className="text-yellow-600 hover:text-yellow-700 bg-yellow-50/50 dark:bg-yellow-950/20"
            >
              <Archive className="w-4 h-4 fill-current" />
            </Button>
          ) : (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => handleStatusChange("archived")}
              disabled={isUpdating}
              title="Archive story"
              className="text-muted-foreground hover:text-yellow-600"
            >
              <Archive className="w-4 h-4" />
            </Button>
          )}

          {/* Read Full Story Button */}
          <Link href={`/story/${story.id}`}>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
              Read
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
