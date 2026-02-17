import { z } from "zod";
import type { JsonValue } from "./types.js";

export const plannerConnectorHintSchema = z.object({
  app: z.string().min(1),
  action: z.string().min(1),
  details: z.string().optional(),
  httpMethod: z.string().optional(),
  endpointHint: z.string().optional()
});

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(jsonValueSchema), z.record(jsonValueSchema)])
);

export const plannedStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  purpose: z.string().min(1),
  connector: plannerConnectorHintSchema,
  params: z.record(jsonValueSchema)
});

export const workflowPlanSchema = z.object({
  workflowName: z.string().min(1),
  summary: z.string().min(1),
  triggerDescription: z.string().min(1),
  steps: z.array(plannedStepSchema).min(1),
  errorStrategy: z.string().min(1)
});

export type WorkflowPlanParsed = z.infer<typeof workflowPlanSchema>;
