import { generateParts, generateSystem } from "@/lib/ai/prompts";
import { generateGeminiSchema, generateRequestSchema, generateResultSchema } from "@/lib/ai/schemas";
import { runAiTask } from "@/lib/ai/server";

/** Writes three headlines, a description and three captions from the form. */
export const maxDuration = 35;

export async function POST(request: Request) {
  return runAiTask(request, {
    input: generateRequestSchema,
    output: generateResultSchema,
    geminiSchema: generateGeminiSchema,
    system: generateSystem,
    parts: generateParts,
    form: (input) => input.form,
  });
}
