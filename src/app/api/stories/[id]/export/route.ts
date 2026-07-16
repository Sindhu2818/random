import { NextRequest, NextResponse } from "next/server";
import { getStoryById } from "@/lib/supabase/story-queries";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    
    // Fetch story from database
    const story = await getStoryById(id);

    if (!story) {
      return new NextResponse("Story not found", { status: 404 });
    }

    // Construct Markdown file content
    const markdownLines = [
      `# ${story.title}`,
      "",
      `- **Author:** ${story.author || "Anonymous"}`,
      `- **Source:** ${story.sourceName} (${story.source})`,
      `- **Original URL:** ${story.url || "N/A"}`,
      `- **Category:** ${story.category.toUpperCase()}`,
      `- **Reading Time:** ${story.readingTimeMinutes} min`,
      `- **AI Quality Score:** ${story.qualityScore !== null ? `${story.qualityScore}/100` : "Unranked"}`,
      `- **Published Date:** ${new Date(story.publishedAt).toLocaleDateString()}`,
      "",
      "---",
      "",
    ];

    if (story.aiSummary) {
      markdownLines.push("## AI Synopsis", "");
      markdownLines.push(`> ${story.aiSummary.replace(/\n/g, "\n> ")}`);
      markdownLines.push("", "---", "");
    }

    if (story.aiHook) {
      markdownLines.push("## AI Hook / Premise", "");
      markdownLines.push(`> *${story.aiHook.replace(/\n/g, "\n> ")}*`);
      markdownLines.push("", "---", "");
    }

    markdownLines.push("## Content", "");
    markdownLines.push(story.content);

    const markdownText = markdownLines.join("\n");

    // Slugify title for a friendly filename
    const safeTitle = story.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    const filename = `${safeTitle || "story"}.md`;

    // Return downloadable file
    return new NextResponse(markdownText, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error exporting story:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
