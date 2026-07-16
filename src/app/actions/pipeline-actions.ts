"use server";

import { runCollectionPipeline } from "@/lib/pipeline/run-pipeline";
import { supabaseServer } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { revalidatePath } from "next/cache";

export interface ActionResult {
  success: boolean;
  message: string;
}

/**
 * Manually triggers the collection pipeline from the dashboard.
 * Runs server-side only — never exposes CRON_SECRET to the browser.
 */
export async function triggerCollectionRun(): Promise<ActionResult> {
  try {
    logger.info("Manual collection run triggered from dashboard", {});
    const summary = await runCollectionPipeline();
    revalidatePath("/");
    return {
      success: true,
      message: `Collected ${summary.storiesStored} new stories (${summary.storiesRejected} rejected, ${summary.storiesDuplicate} duplicates).`,
    };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Manual collection run failed", { error: err.message });
    return { success: false, message: `Pipeline failed: ${err.message}` };
  }
}

/**
 * Deletes ALL stories and rejected_stories rows. Irreversible.
 * Used to reset the dataset during testing so tables don't fill up
 * with junk while you're still tuning collectors/filters.
 */
export async function clearAllStories(): Promise<ActionResult> {
  try {
    const supabase = supabaseServer();

    const { error: storiesError, count: storiesCount } = await supabase
      .from("stories")
      .delete({ count: "exact" })
      .not("id", "is", null); // delete-all guard: matches every row

    if (storiesError) throw new Error(storiesError.message);

    const { error: rejectedError, count: rejectedCount } = await supabase
      .from("rejected_stories")
      .delete({ count: "exact" })
      .not("id", "is", null);

    if (rejectedError) throw new Error(rejectedError.message);

    logger.info("Manual clear-all triggered from dashboard", {
      storiesDeleted: storiesCount,
      rejectedDeleted: rejectedCount,
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Cleared ${storiesCount ?? 0} stories and ${rejectedCount ?? 0} rejected entries.`,
    };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error("Manual clear-all failed", { error: err.message });
    return { success: false, message: `Clear failed: ${err.message}` };
  }
}