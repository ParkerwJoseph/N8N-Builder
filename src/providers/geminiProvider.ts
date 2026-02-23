import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";
import {
  buildJsonRepairUserPrompt,
  buildPlannerUserPrompt,
  plannerJsonRepairSystemPrompt,
  plannerSystemPrompt
} from "../services/plannerPrompt.js";
import type { LlmProvider } from "./base.js";

export class GeminiProvider implements LlmProvider {
  readonly name = "gemini" as const;
  private readonly client: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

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

  async repairPlanJson(brokenModelOutput: string): Promise<string> {
    const model = this.client.getGenerativeModel({ model: config.geminiModel });
    const response = await model.generateContent([
      { text: plannerJsonRepairSystemPrompt },
      { text: buildJsonRepairUserPrompt(brokenModelOutput) }
    ]);

    const text = response.response.text().trim();
    if (!text) {
      throw new Error("Gemini repair call returned an empty response");
    }

    return text;
  }
}
