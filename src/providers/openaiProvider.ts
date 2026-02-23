import OpenAI from "openai";
import { config } from "../config.js";
import {
  buildJsonRepairUserPrompt,
  buildPlannerUserPrompt,
  plannerJsonRepairSystemPrompt,
  plannerSystemPrompt
} from "../services/plannerPrompt.js";
import type { LlmProvider } from "./base.js";

export class OpenAiProvider implements LlmProvider {
  readonly name = "openai" as const;
  private readonly client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async generatePlan(goal: string): Promise<string> {
    const response = await this.client.responses.create({
      model: config.openaiModel,
      temperature: 0.2,
      input: [
        { role: "system", content: plannerSystemPrompt },
        { role: "user", content: buildPlannerUserPrompt(goal) }
      ]
    });

    const text = response.output_text?.trim();
    if (!text) {
      throw new Error("OpenAI returned an empty response");
    }
    return text;
  }

  async repairPlanJson(brokenModelOutput: string): Promise<string> {
    const response = await this.client.responses.create({
      model: config.openaiModel,
      temperature: 0,
      input: [
        { role: "system", content: plannerJsonRepairSystemPrompt },
        { role: "user", content: buildJsonRepairUserPrompt(brokenModelOutput) }
      ]
    });

    const text = response.output_text?.trim();
    if (!text) {
      throw new Error("OpenAI repair call returned an empty response");
    }

    return text;
  }
}
