import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Calendar, User, ExternalLink, FileText, Info } from "lucide-react";
import { getStoryById } from "@/lib/supabase/story-queries";
import { StoryContent } from "@/components/story/story-content";
import { ScoreDisplay } from "@/components/story/score-display";
import { StoryActions } from "@/components/story/story-actions";

interface StoryDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function StoryDetailPage({ params }: StoryDetailPageProps) {
  const { id } = await params;
  const story = await getStoryById(id);

  if (!story) {
    notFound();
  }

  // Category styling classes
  const categoryConfig = {
    horror: "bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 border-red-200/50 dark:border-red-900/30",
    drama: "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border-blue-200/50 dark:border-blue-900/30",
    mystery: "bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 border-purple-200/50 dark:border-purple-900/30",
    twist: "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200/50 dark:border-amber-900/30",
  };

  const currentCategory = story.category || "drama";
  const categoryBadgeClass = categoryConfig[currentCategory] || categoryConfig.drama;

  const formattedDate = new Date(story.publishedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex-1 bg-background text-foreground py-8">
      <div className="container mx-auto px-4 max-w-7xl flex flex-col gap-6">
        {/* Navigation Breadcrumb */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>

        {/* Title, Category and Meta */}
        <div className="flex flex-col gap-3 border-b border-border pb-6">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${categoryBadgeClass}`}>
              {story.category.charAt(0).toUpperCase() + story.category.slice(1)}
            </span>
            <span className="text-muted-foreground text-xs">•</span>
            <span className="text-muted-foreground text-xs flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formattedDate}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
            {story.title}
          </h1>

          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <span className="inline-flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              By <strong className="text-foreground font-semibold">{story.author || "anonymous"}</strong>
            </span>
            <span>•</span>
            <span>
              Source: <strong className="text-foreground font-semibold">{story.sourceName}</strong>
            </span>
            {story.url && (
              <>
                <span>•</span>
                <a
                  href={story.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-500 hover:text-blue-600 hover:underline font-semibold"
                >
                  View Original URL
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </div>

        {/* Main layout grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Main content pane */}
          <div className="lg:col-span-2 space-y-6">
            {/* Spotlight AI Hook */}
            {story.aiHook && (
              <div className="p-5 border-l-4 border-primary bg-muted/40 rounded-r-xl shadow-xs">
                <span className="text-xs font-bold text-primary uppercase tracking-wider block mb-1">
                  AI Hook / Premise
                </span>
                <p className="text-foreground italic text-base md:text-lg leading-relaxed">
                  &ldquo;{story.aiHook}&rdquo;
                </p>
              </div>
            )}

            {/* Story Text */}
            <div className="border border-border bg-card p-6 md:p-8 rounded-xl shadow-xs">
              <StoryContent content={story.content} />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions panel */}
            <StoryActions story={story} />

            {/* AI Scores display */}
            <ScoreDisplay
              qualityScore={story.qualityScore}
              horrorScore={story.horrorScore}
              dramaScore={story.dramaScore}
              mysteryScore={story.mysteryScore}
              twistScore={story.twistScore}
            />

            {/* AI Summary if available */}
            {story.aiSummary && (
              <div className="p-5 border border-border bg-card rounded-xl shadow-xs space-y-3">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <FileText className="w-5 h-5 text-blue-500" />
                  <h3 className="font-bold text-foreground">AI Synopsis</h3>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed text-justify">
                  {story.aiSummary}
                </p>
              </div>
            )}

            {/* Metadata detail specifications */}
            <div className="p-5 border border-border bg-card rounded-xl shadow-xs space-y-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Info className="w-4 h-4" />
                <h3 className="font-bold text-foreground">Pipeline Details</h3>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span>Reading Speed:</span>
                  <span className="text-foreground font-semibold">{story.readingTimeMinutes} min read</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Original Votes/Score:</span>
                  <span className="text-foreground font-semibold">{story.originalScore}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Ingested Timestamp:</span>
                  <span className="text-foreground font-semibold">
                    {new Date(story.collectedAt).toLocaleDateString()}
                  </span>
                </div>
                {story.aiProvider && (
                  <div className="flex justify-between items-center">
                    <span>LLM Model:</span>
                    <span className="text-foreground font-semibold">{story.aiProvider}</span>
                  </div>
                )}

                {story.aiKeywords && story.aiKeywords.length > 0 && (
                  <div className="pt-3 border-t border-border mt-3">
                    <span className="block font-bold text-foreground mb-1.5">Story Keywords:</span>
                    <div className="flex flex-wrap gap-1">
                      {story.aiKeywords.map((tag) => (
                        <span
                          key={tag}
                          className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded text-[10px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
