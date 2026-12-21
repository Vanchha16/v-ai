import { analyzeParts, analyzeSystem } from "@/lib/ai/prompts";
import { analyzeGeminiSchema, analyzeRequestSchema, analyzeResultSchema } from "@/lib/ai/schemas";
import { runAiTask } from "@/lib/ai/server";

/** Looks at a product photo and suggests a name, a description and three headlines. */
export const maxDuration = 35;

export async function POST(request: Request) {
  return runAiTask(request, {
    input: analyzeRequestSchema,
    output: analyzeResultSchema,
    geminiSchema: analyzeGeminiSchema,
    system: analyzeSystem,
    parts: analyzeParts,
    form: (input) => ({ ...input.form, shopType: input.shopType }),
  });
}
