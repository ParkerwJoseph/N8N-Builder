import { ZodError } from "zod";
import { getProvider } from "../providers/index.js";
import type { GenerateRequest, GenerationResult, ProviderOutput, WorkflowPlan } from "../types.js";
import { resolveConnector } from "./connectorResolver.js";
import { compileToN8n } from "./workflowCompiler.js";
import { parseProviderPlan } from "./workflowPlanner.js";
import { validateN8nWorkflow } from "./workflowValidator.js";

interface ScoredPlan {
  score: number;
  output: ProviderOutput;
}

function summarizeZodError(error: ZodError): string {
  const issues = error.issues.slice(0, 6).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });

  const suffix = error.issues.length > 6 ? ` (+${error.issues.length - 6} more)` : "";
  return issues.join(" | ") + suffix;
}

function scorePlan(plan: WorkflowPlan): number {
  let known = 0;
  let unknown = 0;

  for (const step of plan.steps) {
    const resolution = resolveConnector(step.connector.app, step.connector.action);
    if (resolution.known) {
      known += 1;
    } else {
      unknown += 1;
    }
  }

  return known * 4 + plan.steps.length - unknown * 6;
}

function chooseWinner(outputs: ProviderOutput[]): ProviderOutput {
  const scored: ScoredPlan[] = outputs.map((output) => ({
    output,
    score: scorePlan(output.plan)
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored[0].output;
}

export async function generateWorkflow(request: GenerateRequest): Promise<GenerationResult> {
  if (!request.goal?.trim()) {
    throw new Error("Goal is required");
  }
  if (!request.selectedProviders || request.selectedProviders.length === 0) {
    throw new Error("At least one model provider must be selected");
  }

  const providers = request.selectedProviders.map((providerName) => ({
    providerName,
    adapter: getProvider(providerName)
  }));

  const providerOutputs: ProviderOutput[] = [];
  const parseErrors: string[] = [];

  await Promise.all(
    providers.map(async ({ providerName, adapter }) => {
      try {
        const raw = await adapter.generatePlan(request.goal);
        const parsed = parseProviderPlan(providerName, raw);
        providerOutputs.push(parsed);
      } catch (error) {
        if (error instanceof ZodError) {
          parseErrors.push(`${providerName}: schema parse failed - ${summarizeZodError(error)}`);
          return;
        }
        if (error instanceof Error) {
          parseErrors.push(`${providerName}: ${error.message}`);
          return;
        }
        parseErrors.push(`${providerName}: unknown generation error`);
      }
    })
  );

  if (providerOutputs.length === 0) {
    throw new Error(`All model calls failed. ${parseErrors.join(" | ")}`);
  }

  const winner = chooseWinner(providerOutputs);
  const requireVerifiedEndpoints = request.requireVerifiedEndpoints ?? true;

  const compileResult = await compileToN8n(winner.plan, {
    strictNativeConnectors: request.strictNativeConnectors,
    apiKeys: request.apiKeys,
    requireVerifiedEndpoints
  });

  if (requireVerifiedEndpoints && compileResult.unverifiedHttpEndpoints.length > 0) {
    const messages = compileResult.unverifiedHttpEndpoints.slice(0, 3).map((entry) => {
      return `${entry.app}/${entry.action}: ${entry.reason}`;
    });
    const suffix =
      compileResult.unverifiedHttpEndpoints.length > 3
        ? ` (+${compileResult.unverifiedHttpEndpoints.length - 3} more)`
        : "";
    throw new Error(`Endpoint verification failed. ${messages.join(" | ")}${suffix}`);
  }

  const validation = validateN8nWorkflow(compileResult.workflow);
  if (!validation.valid) {
    throw new Error(`Generated workflow failed validation: ${validation.errors.join(" | ")}`);
  }

  const warnings = [...compileResult.warnings];
  warnings.push(
    `Quality checks completed: ${compileResult.verifiedHttpEndpoints.length} docs-verified HTTP endpoint(s), ${compileResult.unverifiedHttpEndpoints.length} unverified endpoint(s).`
  );
  if (providerOutputs.length > 1) {
    warnings.push(
      `Ensemble mode ran ${providerOutputs.length} models and selected '${winner.provider}' based on connector compatibility scoring.`
    );
  }
  if (parseErrors.length > 0) {
    warnings.push(...parseErrors.map((entry) => `Non-fatal provider issue: ${entry}`));
  }

  return {
    mode: providerOutputs.length > 1 ? "ensemble" : "single",
    selectedProviders: request.selectedProviders,
    winner: winner.provider,
    plannerOutputs: providerOutputs,
    unresolvedApps: compileResult.unresolvedApps,
    verifiedHttpEndpoints: compileResult.verifiedHttpEndpoints,
    unverifiedHttpEndpoints: compileResult.unverifiedHttpEndpoints,
    warnings,
    workflow: compileResult.workflow
  };
}
