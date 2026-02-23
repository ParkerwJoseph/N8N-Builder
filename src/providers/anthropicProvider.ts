import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import {
  buildJsonRepairUserPrompt,
  buildPlannerUserPrompt,
  plannerJsonRepairSystemPrompt,
  plannerSystemPrompt
} from "../services/plannerPrompt.js";
import type { LlmProvider } from "./base.js";

export class AnthropicProvider implements LlmProvider {
  readonly name = "anthropic" as const;
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async generatePlan(goal: string): Promise<string> {
    const response = await this.client.messages.create({
      model: config.anthropicModel,
      max_tokens: 2000,
      temperature: 0.2,
      system: plannerSystemPrompt,
      messages: [{ role: "user", content: buildPlannerUserPrompt(goal) }]
    });

    const text = response.content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("\n")
      .trim();

    if (!text) {
      throw new Error("Anthropic returned an empty response");
    }

    return text;
  }

  async repairPlanJson(brokenModelOutput: string): Promise<string> {
    const response = await this.client.messages.create({
      model: config.anthropicModel,
      max_tokens: 2400,
      temperature: 0,
      system: plannerJsonRepairSystemPrompt,
      messages: [{ role: "user", content: buildJsonRepairUserPrompt(brokenModelOutput) }]
    });

    const text = response.content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("\n")
      .trim();

    if (!text) {
      throw new Error("Anthropic repair call returned an empty response");
    }

    return text;
  }
}
