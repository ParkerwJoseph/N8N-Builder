import type { ModelProvider } from "../types.js";

export interface LlmProvider {
  name: ModelProvider;
  generatePlan(goal: string): Promise<string>;
  repairPlanJson?(brokenModelOutput: string): Promise<string>;
}
