"use client";

import React, { useState, useTransition } from "react";
import { RefreshCw, Trash2, Loader2 } from "lucide-react";
import { triggerCollectionRun, clearAllStories } from "@/app/actions/pipeline-actions";

export function PipelineControls() {
  const [isRunning, startRunTransition] = useTransition();
  const [isClearing, startClearTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function handleRunNow() {
    setFeedback(null);
    startRunTransition(async () => {
      const result = await triggerCollectionRun();
      setFeedback({ type: result.success ? "success" : "error", text: result.message });
    });
  }

  function handleClear() {
    const confirmed = window.confirm(
      "This permanently deletes ALL stories and rejected entries. This cannot be undone. Continue?"
    );
    if (!confirmed) return;

    setFeedback(null);
    startClearTransition(async () => {
      const result = await clearAllStories();
      setFeedback({ type: result.success ? "success" : "error", text: result.message });
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleRunNow}
          disabled={isRunning || isClearing}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-primary text-primary-foreground px-3 py-1.5 text-sm font-medium shadow-xs transition-colors hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isRunning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {isRunning ? "Running…" : "Run Now"}
        </button>

        <button
          onClick={handleClear}
          disabled={isRunning || isClearing}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card text-destructive px-3 py-1.5 text-sm font-medium shadow-xs transition-colors hover:bg-destructive/10 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isClearing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
          {isClearing ? "Clearing…" : "Clear Stories"}
        </button>
      </div>

      {feedback && (
        <p
          className={`text-xs font-medium ${
            feedback.type === "success" ? "text-green-600" : "text-destructive"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}