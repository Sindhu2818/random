import React from "react";
import { Story } from "@/lib/types/story";
import { StoryCard } from "./story-card";
import { Ghost, Inbox } from "lucide-react";

interface StoryGridProps {
  stories: Story[];
  isLoading?: boolean;
}

export function StoryGrid({ stories, isLoading = false }: StoryGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col bg-card border border-border rounded-xl h-[280px] overflow-hidden shadow-xs animate-pulse"
          >
            {/* Header skeleton */}
            <div className="p-5 flex-1 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div className="h-5 bg-muted rounded-full w-20" />
                <div className="h-5 bg-muted rounded-md w-24" />
              </div>
              <div className="space-y-2">
                <div className="h-6 bg-muted rounded-md w-full" />
                <div className="h-6 bg-muted rounded-md w-2/3" />
              </div>
              <div className="h-3 bg-muted rounded-md w-36" />
              <div className="space-y-1.5 mt-2">
                <div className="h-4 bg-muted rounded-md w-full" />
                <div className="h-4 bg-muted rounded-md w-full" />
                <div className="h-4 bg-muted rounded-md w-4/5" />
              </div>
            </div>
            {/* Footer skeleton */}
            <div className="px-5 py-3 border-t border-border bg-muted/20 flex justify-between items-center">
              <div className="h-3 bg-muted rounded-md w-20" />
              <div className="flex gap-2">
                <div className="w-8 h-7 bg-muted rounded-md" />
                <div className="w-8 h-7 bg-muted rounded-md" />
                <div className="w-16 h-7 bg-muted rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (stories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 border border-dashed border-border rounded-2xl bg-muted/10 text-center">
        <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-4 text-muted-foreground">
          <Inbox className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-foreground">No stories found</h3>
        <p className="text-muted-foreground text-sm max-w-xs mt-1.5 leading-normal">
          We couldn&apos;t find any stories matching your filters. Try resetting or adjusting your parameters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </div>
  );
}
