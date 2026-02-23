import { workflowPlanSchema } from "../schema.js";
import type { ProviderOutput, WorkflowPlan, ModelProvider } from "../types.js";
import { parseJsonObject } from "../utils/json.js";

export function parseProviderPlan(provider: ModelProvider, rawText: string): ProviderOutput {
  const parsed = workflowPlanSchema.parse(parseJsonObject(rawText));

  const normalized: WorkflowPlan = {
    workflowName: parsed.workflowName,
    summary: parsed.summary,
    triggerDescription: parsed.triggerDescription,
    steps: parsed.steps,
    errorStrategy: parsed.errorStrategy
  };

  return {
    provider,
    rawText,
    plan: normalized
  };
}
