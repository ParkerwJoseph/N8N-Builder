import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";
import { buildPlannerUserPrompt, plannerSystemPrompt } from "../services/plannerPrompt.js";
import type { LlmProvider } from "./base.js";

export class GeminiProvider implements LlmProvider {
  readonly name = "gemini" as const;
  private readonly client = new GoogleGenerativeAI(config.geminiApiKey);

  async generatePlan(goal: string): Promise<string> {
    const model = this.client.getGenerativeModel({ model: config.geminiModel });
    const response = await model.generateContent([
      { text: plannerSystemPrompt },
      { text: buildPlannerUserPrompt(goal) }
    ]);

    const text = response.response.text().trim();
    if (!text) {
      throw new Error("Gemini returned an empty response");
    }

    return text;
  }
}
