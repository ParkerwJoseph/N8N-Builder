import { workflowPlanSchema } from "../schema.js";
import type { ProviderOutput, WorkflowPlan, ModelProvider } from "../types.js";
import { extractJsonObject } from "../utils/json.js";

export function parseProviderPlan(provider: ModelProvider, rawText: string): ProviderOutput {
  const json = extractJsonObject(rawText);
  const parsed = workflowPlanSchema.parse(JSON.parse(json));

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
