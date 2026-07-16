import { NextRequest, NextResponse } from "next/server";
import { updateStoryStatus } from "@/lib/supabase/story-queries";
import { StoryStatus } from "@/lib/types/story";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    
    // Parse request body
    const body = await request.json();
    const { status } = body;

    // Validate status parameter
    if (!status || !["active", "favorited", "archived"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be 'active', 'favorited', or 'archived'." },
        { status: 400 }
      );
    }

    // Update story status in DB
    const updatedStory = await updateStoryStatus(id, status as StoryStatus);

    if (!updatedStory) {
      return NextResponse.json(
        { error: "Story not found or update failed" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, story: updatedStory });
  } catch (error) {
    console.error("Error updating story status API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
