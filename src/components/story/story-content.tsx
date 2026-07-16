import React from "react";

interface StoryContentProps {
  content: string;
}

export function StoryContent({ content }: StoryContentProps) {
  if (!content) return null;

  // Split by double newlines (or multiple newlines) and filter out empty paragraphs
  const paragraphs = content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  // If there are no double newlines, try splitting by single newlines
  const finalParagraphs = paragraphs.length > 1 
    ? paragraphs 
    : content.split(/\n/).map((p) => p.trim()).filter((p) => p.length > 0);

  return (
    <div className="space-y-6">
      {finalParagraphs.map((para, index) => (
        <p
          key={index}
          className="text-foreground/90 text-base md:text-lg leading-relaxed font-sans antialiased text-justify tracking-normal"
        >
          {para}
        </p>
      ))}
    </div>
  );
}
