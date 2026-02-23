import cors from "cors";
import express from "express";
import { z } from "zod";
import { config } from "./config.js";
import { generateWorkflow } from "./services/modelOrchestrator.js";
import type { ModelProvider } from "./types.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

const requestSchema = z.object({
  goal: z.string().min(10),
  selectedProviders: z
    .array(z.enum(["openai", "anthropic", "gemini"]))
    .min(1)
    .max(3)
    .transform((providers) => [...new Set(providers)] as ModelProvider[]),
  strictNativeConnectors: z.boolean().optional().default(false),
  requireVerifiedEndpoints: z.boolean().optional().default(true),
  providerApiKeys: z
    .object({
      openai: z.string().min(1).optional(),
      anthropic: z.string().min(1).optional(),
      gemini: z.string().min(1).optional()
    })
    .optional()
    .default({}),
  apiKeys: z.record(z.string(), z.string()).optional().default({})
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    configuredProviders: {
      openai: Boolean(config.openaiApiKey),
      anthropic: Boolean(config.anthropicApiKey),
      gemini: Boolean(config.geminiApiKey)
    }
  });
});

app.post("/api/generate", async (req, res) => {
  try {
    const payload = requestSchema.parse(req.body);
    const result = await generateWorkflow(payload);

    res.json({
      mode: result.mode,
      winner: result.winner,
      selectedProviders: result.selectedProviders,
      unresolvedApps: result.unresolvedApps,
      verifiedHttpEndpoints: result.verifiedHttpEndpoints,
      unverifiedHttpEndpoints: result.unverifiedHttpEndpoints,
      warnings: result.warnings,
      plannerSummaries: result.plannerOutputs.map((output) => ({
        provider: output.provider,
        workflowName: output.plan.workflowName,
        summary: output.plan.summary,
        steps: output.plan.steps.length
      })),
      workflowJson: result.workflow
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        error: "Invalid request",
        issues: error.issues
      });
      return;
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: message });
  }
});

app.listen(config.port, () => {
  console.log(`n8n Workflow Pro Builder listening on http://localhost:${config.port}`);
});
