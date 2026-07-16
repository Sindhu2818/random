"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Archive, Download, ArrowLeft } from "lucide-react";
import { Story, StoryStatus } from "@/lib/types/story";
import { Button } from "@/components/ui/button";

interface StoryActionsProps {
  story: Story;
}

export function StoryActions({ story }: StoryActionsProps) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);

  const isFavorited = story.status === "favorited";
  const isArchived = story.status === "archived";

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
      console.error("Error updating status:", err);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-5 border border-border bg-card rounded-xl shadow-xs">
      <h3 className="font-bold text-foreground text-sm uppercase tracking-wider text-muted-foreground border-b border-border pb-3">
        Story Actions
      </h3>

      <div className="flex flex-col gap-2.5">
        {/* Favorite Button */}
        <Button
          variant={isFavorited ? "default" : "outline"}
          onClick={() => handleStatusChange(isFavorited ? "active" : "favorited")}
          disabled={isUpdating}
          className={`w-full justify-start h-10 gap-2.5 font-semibold text-xs transition-colors ${
            isFavorited
              ? "bg-red-600 hover:bg-red-700 text-white"
              : "text-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20"
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? "fill-current text-white" : ""}`} />
          {isFavorited ? "Favorited Story" : "Add to Favorites"}
        </Button>

        {/* Archive Button */}
        <Button
          variant={isArchived ? "default" : "outline"}
          onClick={() => handleStatusChange(isArchived ? "active" : "archived")}
          disabled={isUpdating}
          className={`w-full justify-start h-10 gap-2.5 font-semibold text-xs transition-colors ${
            isArchived
              ? "bg-yellow-600 hover:bg-yellow-700 text-white"
              : "text-foreground hover:bg-yellow-50 hover:text-yellow-600 dark:hover:bg-yellow-950/20"
          }`}
        >
          <Archive className={`w-4 h-4 ${isArchived ? "fill-current text-white" : ""}`} />
          {isArchived ? "Archived Story" : "Archive Story"}
        </Button>

        {/* Export Markdown Button */}
        <a
          href={`/api/stories/${story.id}/export`}
          download
          className="w-full"
        >
          <Button
            variant="outline"
            className="w-full justify-start h-10 gap-2.5 font-semibold text-xs text-foreground hover:bg-primary/10 hover:text-primary"
          >
            <Download className="w-4 h-4" />
            Export as Markdown
          </Button>
        </a>
      </div>
    </div>
  );
}
