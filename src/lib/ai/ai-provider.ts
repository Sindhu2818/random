import { GoogleGenerativeAI } from "@google/generative-ai";
import { OpenAI } from "openai";
import { serverEnv } from "@/lib/validation";
import { AIAnalysisResult } from "@/lib/types/story";
import { aiAnalysisSchema } from "@/lib/validation";
import { logger } from "@/lib/utils/logger";

const SYSTEM_PROMPT = `You are an expert story analyst. Your job is to analyze the provided story and output a JSON object containing evaluation scores, a summary, a hook, category classification, and keywords.

You MUST respond with a valid JSON object matching the following structure:
{
  "qualityScore": number (0-100, overall quality/writing/impact of the story),
  "horrorScore": number (0-100, intensity of horror elements, tension, dread),
  "mysteryScore": number (0-100, presence of mystery, investigation, unanswered questions),
  "dramaScore": number (0-100, emotional depth, interpersonal conflict, character arcs),
  "twistScore": number (0-100, presence and execution of a plot twist),
  "emotionalScore": number (0-100, emotional resonance, empathy, sadness, joy),
  "endingStrength": number (0-100, how satisfying, shocking, or well-executed the ending is),
  "originalityScore": number (0-100, how unique/creative the premise and execution are),
  "engagementPrediction": number (0-100, how likely it is to perform well/engage readers),
  "summary": "string (10-1000 characters, a concise summary of the plot)",
  "hook": "string (5-300 characters, a compelling hook to entice readers)",
  "suggestedCategory": "horror" | "drama" | "mystery" | "twist" (the primary category this story fits best),
  "keywords": ["string", ...] (1 to 15 descriptive keywords/tags, lowercase)
}

Important Rules:
1. All scores must be integers between 0 and 100 inclusive.
2. The summary must be between 10 and 1000 characters.
3. The hook must be between 5 and 300 characters.
4. suggestedCategory MUST be one of "horror", "drama", "mystery", "twist".
5. Provide between 1 and 15 keywords.
6. Return ONLY the JSON object. Do not include markdown code block formatting (like \`\`\`json) in your raw response unless forced, and make sure the response is valid JSON.`;

/**
 * Strips markdown code blocks (e.g. ```json ... ```) that the LLM might include in its response.
 */
function cleanJsonResponse(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/i, "");
    cleaned = cleaned.replace(/\n?```$/, "");
  }
  return cleaned.trim();
}

/**
 * Direct function to run AI analysis for a story using the specified or default AI provider.
 */
export async function analyzeStoryWithAI(
  title: string,
  content: string,
  providerOverride?: "grok" | "gemini"
): Promise<AIAnalysisResult> {
  const env = serverEnv();
  const provider = providerOverride || env.AI_ANALYZE_PROVIDER || env.AI_PROVIDER || "grok";

  const userPrompt = `Story Title: ${title}\n\nStory Content:\n${content}`;

  logger.info("Sending story to AI provider for analysis", { title, provider });

  let rawResponseText = "";

  if (provider === "grok") {
    if (!env.GROK_API_KEY) {
      throw new Error("GROK_API_KEY is required but not set in environment variables");
    }

    const client = new OpenAI({
      apiKey: env.GROK_API_KEY,
      baseURL: "https://api.x.ai/v1",
    });

    const modelName = env.GROK_MODEL || "grok-2-1212"; // Fallback to current fast model

    const completion = await client.chat.completions.create({
      model: modelName,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    rawResponseText = completion.choices[0]?.message?.content || "";
  } else if (provider === "gemini") {
    if (!env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is required but not set in environment variables");
    }

    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const modelName = env.GEMINI_MODEL || "gemini-1.5-flash";

    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    });

    rawResponseText = result.response.text();
  } else {
    throw new Error(`Unsupported AI provider: ${provider}`);
  }

  if (!rawResponseText) {
    throw new Error(`Empty response returned by AI provider: ${provider}`);
  }

  const cleanedJson = cleanJsonResponse(rawResponseText);
  
  try {
    const parsedData = JSON.parse(cleanedJson);
    // Validate with Zod schema from src/lib/validation.ts
    const validatedData = aiAnalysisSchema.parse(parsedData);
    return validatedData as AIAnalysisResult;
  } catch (error: unknown) {
    logger.error("AI output JSON parsing or schema validation failed", {
      title,
      provider,
      rawTextLength: rawResponseText.length,
      cleanedJsonSnippet: cleanedJson.slice(0, 200),
      error: error instanceof Error ? error.message : String(error),
    });
    throw new Error(`AI response failed validation: ${error instanceof Error ? error.message : String(error)}`);
  }
}
