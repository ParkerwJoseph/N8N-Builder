import { v4 as uuidv4 } from "uuid";
import type {
  N8nConnections,
  N8nNode,
  N8nWorkflow,
  PlannedStep,
  UnverifiedHttpEndpoint,
  VerifiedHttpEndpoint,
  WorkflowPlan
} from "../types.js";
import { resolveConnector } from "./connectorResolver.js";
import { verifyEndpointFromDocs } from "./developerDocsVerifier.js";

interface CompileOptions {
  strictNativeConnectors?: boolean;
  apiKeys?: Record<string, string>;
  requireVerifiedEndpoints?: boolean;
}

interface CompileResult {
  workflow: N8nWorkflow;
  unresolvedApps: string[];
  warnings: string[];
  verifiedHttpEndpoints: VerifiedHttpEndpoint[];
  unverifiedHttpEndpoints: UnverifiedHttpEndpoint[];
}

interface HttpFallbackOptions {
  method?: string;
  endpointUrl?: string;
  resolvedApiKey?: string;
  extraHeaders?: Record<string, string>;
}

function normalizeAction(action: string): string {
  return action.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function domainSlug(app: string): string {
  return app
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^\d+/, "service");
}

function envKey(app: string): string {
  return `${app.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_API_KEY`;
}

function asString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isWebhookStep(step: PlannedStep): boolean {
  return normalizeToken(step.connector.app).includes("webhook") || normalizeToken(step.connector.action).includes("webhook");
}

function isScheduleStep(step: PlannedStep): boolean {
  const appToken = normalizeToken(step.connector.app);
  const actionToken = normalizeToken(step.connector.action);
  return (
    appToken.includes("schedule") ||
    appToken.includes("cron") ||
    appToken.includes("timer") ||
    actionToken.includes("schedule") ||
    actionToken.includes("cron")
  );
}

function buildWebhookTriggerNode(step: PlannedStep | undefined, triggerDescription: string, nodeName: string): N8nNode {
  const httpMethod = asString(step?.params.httpMethod ?? step?.params.method ?? step?.connector.httpMethod)?.toUpperCase() ?? "POST";
  const rawPath = asString(step?.params.path ?? step?.params.webhookPath) ?? "workflow-webhook";
  const path = rawPath.replace(/^\/+/, "");

  return {
    id: uuidv4(),
    name: nodeName,
    type: "n8n-nodes-base.webhook",
    typeVersion: 2,
    position: [180, 280],
    parameters: {
      path,
      httpMethod,
      responseMode: "onReceived",
      notes: triggerDescription
    }
  };
}

function buildScheduleTriggerNode(step: PlannedStep | undefined, nodeName: string): N8nNode {
  const cronExpression = asString(step?.params.cronExpression ?? step?.params.cron ?? step?.params.expression);
  const minutesRaw = Number(step?.params.minutesInterval ?? step?.params.minutes ?? step?.params.intervalMinutes);
  const hasMinutes = Number.isFinite(minutesRaw) && minutesRaw > 0;
  const minutesInterval = hasMinutes ? Math.min(59, Math.max(1, Math.floor(minutesRaw))) : 5;

  const rule = cronExpression
    ? {
        interval: [
          {
            field: "cronExpression",
            expression: cronExpression
          }
        ]
      }
    : {
        interval: [
          {
            field: "minutes",
            minutesInterval
          }
        ]
      };

  return {
    id: uuidv4(),
    name: nodeName,
    type: "n8n-nodes-base.scheduleTrigger",
    typeVersion: 1.3,
    position: [180, 280],
    parameters: {
      rule
    }
  };
}

function addConnection(
  connections: N8nConnections,
  sourceNode: string,
  sourceOutputIndex: number,
  targetNode: string,
  targetInputIndex = 0
): void {
  if (!connections[sourceNode]) {
    connections[sourceNode] = { main: [] };
  }
  if (!connections[sourceNode].main[sourceOutputIndex]) {
    connections[sourceNode].main[sourceOutputIndex] = [];
  }

  connections[sourceNode].main[sourceOutputIndex].push({
    node: targetNode,
    type: "main",
    index: targetInputIndex
  });
}

function makeUniqueName(base: string, seen: Set<string>): string {
  const cleaned = base.trim() || "Step";
  if (!seen.has(cleaned)) {
    seen.add(cleaned);
    return cleaned;
  }

  let counter = 2;
  while (seen.has(`${cleaned} ${counter}`)) {
    counter += 1;
  }

  const unique = `${cleaned} ${counter}`;
  seen.add(unique);
  return unique;
}

function buildNativeNode(
  stepTitle: string,
  nodeType: string,
  typeVersion: number,
  params: Record<string, unknown>,
  x: number,
  y: number
): N8nNode {
  return {
    id: uuidv4(),
    name: stepTitle,
    type: nodeType,
    typeVersion,
    position: [x, y],
    parameters: params,
    onError: "continueErrorOutput"
  };
}

function buildNoOpNode(stepTitle: string, params: Record<string, unknown>, x: number, y: number): N8nNode {
  return {
    id: uuidv4(),
    name: stepTitle,
    type: "n8n-nodes-base.noOp",
    typeVersion: 1,
    position: [x, y],
    parameters: params,
    onError: "continueErrorOutput"
  };
}

function buildHttpFallbackNode(
  stepTitle: string,
  app: string,
  action: string,
  params: Record<string, unknown>,
  x: number,
  y: number,
  options: HttpFallbackOptions
): N8nNode {
  const key = envKey(app);
  const method = (options.method ?? "POST").toUpperCase();
  const safeUrl = options.endpointUrl ?? `https://api.${domainSlug(app)}.com/v1/${normalizeAction(action) || "endpoint"}`;

  const headerParameters: Array<{ name: string; value: string }> = [
    {
      name: "Authorization",
      value: options.resolvedApiKey ? `Bearer ${options.resolvedApiKey}` : `=Bearer {{$json.${key} || $env.${key}}}`
    },
    {
      name: "Content-Type",
      value: "application/json"
    }
  ];

  for (const [name, value] of Object.entries(options.extraHeaders ?? {})) {
    const normalizedName = name.toLowerCase();
    if (normalizedName === "authorization" || normalizedName === "content-type") {
      continue;
    }
    headerParameters.push({ name, value });
  }

  return {
    id: uuidv4(),
    name: stepTitle,
    type: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    position: [x, y],
    onError: "continueErrorOutput",
    parameters: {
      method,
      url: safeUrl,
      authentication: "none",
      sendHeaders: true,
      headerParameters: {
        parameters: headerParameters
      },
      sendBody: method !== "GET",
      specifyBody: "json",
      jsonBody: `={{JSON.stringify($json.${key}_REQUEST_BODY || ${JSON.stringify(params)})}}`
    }
  };
}

export async function compileToN8n(plan: WorkflowPlan, options: CompileOptions = {}): Promise<CompileResult> {
  const nodes: N8nNode[] = [];
  const connections: N8nConnections = {};
  const unresolvedApps = new Set<string>();
  const warnings: string[] = [];
  const names = new Set<string>();
  const verifiedHttpEndpoints: VerifiedHttpEndpoint[] = [];
  const unverifiedHttpEndpoints: UnverifiedHttpEndpoint[] = [];

  const requireVerifiedEndpoints = options.requireVerifiedEndpoints ?? true;

  const startsWithWebhook = plan.steps.length > 0 && isWebhookStep(plan.steps[0]);
  const startsWithSchedule = plan.steps.length > 0 && isScheduleStep(plan.steps[0]);
  const webhookMentionedInTrigger = /webhook/i.test(plan.triggerDescription);
  const scheduleMentionedInTrigger = /schedule|cron|every\s+\d+\s*(minute|hour|day|week|month)/i.test(plan.triggerDescription);

  const useWebhookTrigger = startsWithWebhook || webhookMentionedInTrigger;
  const useScheduleTrigger = !useWebhookTrigger && (startsWithSchedule || scheduleMentionedInTrigger);

  const triggerName = makeUniqueName(
    useWebhookTrigger ? "Webhook Trigger" : useScheduleTrigger ? "Schedule Trigger" : "Manual Trigger",
    names
  );
  const trigger: N8nNode = useWebhookTrigger
    ? buildWebhookTriggerNode(startsWithWebhook ? plan.steps[0] : undefined, plan.triggerDescription, triggerName)
    : useScheduleTrigger
      ? buildScheduleTriggerNode(startsWithSchedule ? plan.steps[0] : undefined, triggerName)
    : {
        id: uuidv4(),
        name: triggerName,
        type: "n8n-nodes-base.manualTrigger",
        typeVersion: 1,
        position: [180, 280],
        parameters: {}
      };
  nodes.push(trigger);

  const executableSteps = startsWithWebhook || startsWithSchedule ? plan.steps.slice(1) : plan.steps;
  if (startsWithWebhook) {
    warnings.push("Detected webhook trigger in plan steps; converted first step into n8n Webhook trigger node.");
  }
  if (startsWithSchedule) {
    warnings.push("Detected schedule trigger in plan steps; converted first step into n8n Schedule Trigger node.");
  }

  const successName = makeUniqueName("Success Terminal", names);
  const successTerminal: N8nNode = {
    id: uuidv4(),
    name: successName,
    type: "n8n-nodes-base.noOp",
    typeVersion: 1,
    position: [200 + (executableSteps.length + 1) * 280, 220],
    parameters: {
      notice: "Workflow completed"
    }
  };

  const errorName = makeUniqueName("Error Terminal", names);
  const errorTerminal: N8nNode = {
    id: uuidv4(),
    name: errorName,
    type: "n8n-nodes-base.noOp",
    typeVersion: 1,
    position: [200 + (executableSteps.length + 1) * 280, 520],
    parameters: {
      notice: "Route all node failures to this branch"
    }
  };

  let previousNodeName = trigger.name;

  for (const [index, step] of executableSteps.entries()) {
    const stepName = makeUniqueName(`${index + 1}. ${step.title}`, names);
    const x = 200 + (index + 1) * 280;
    const y = 280;
    const resolution = resolveConnector(step.connector.app, step.connector.action);

    let node: N8nNode;

    if (isWebhookStep(step)) {
      warnings.push(`Found webhook step '${step.title}' after trigger. Converted this step to a no-op to keep workflow executable.`);
      node = buildNoOpNode(
        stepName,
        {
          _builderAction: step.connector.action,
          _builderPurpose: step.purpose,
          _note: "Webhook steps are only valid as triggers in this builder."
        },
        x,
        y
      );
    } else if (isScheduleStep(step)) {
      warnings.push(`Found schedule step '${step.title}' after trigger. Converted this step to a no-op to keep workflow executable.`);
      node = buildNoOpNode(
        stepName,
        {
          _builderAction: step.connector.action,
          _builderPurpose: step.purpose,
          _note: "Schedule/cron steps are only valid as trigger steps in this builder."
        },
        x,
        y
      );
    } else if (resolution.known && resolution.connector) {
      const actionKey = normalizeAction(step.connector.action);
      const actionTemplate = resolution.connector.actionTemplates[actionKey];

      if (!actionTemplate && options.strictNativeConnectors) {
        warnings.push(
          `App '${step.connector.app}' has a native connector but action '${step.connector.action}' has no template. Generated generic native node.`
        );
      }

      node = buildNativeNode(
        stepName,
        resolution.connector.nodeType,
        resolution.connector.typeVersion ?? 1,
        {
          ...actionTemplate?.defaultParams,
          ...step.params,
          _builderAction: step.connector.action,
          _builderPurpose: step.purpose
        },
        x,
        y
      );
    } else {
      unresolvedApps.add(step.connector.app);
      const docsResult = await verifyEndpointFromDocs({
        app: step.connector.app,
        action: step.connector.action
      });

      if (docsResult.verified && docsResult.url && docsResult.method && docsResult.docsUrl) {
        warnings.push(
          `Using docs-verified HTTP fallback for '${step.connector.app}' action '${step.connector.action}' (${docsResult.method} ${docsResult.url}).`
        );
        verifiedHttpEndpoints.push({
          app: step.connector.app,
          action: step.connector.action,
          method: docsResult.method,
          url: docsResult.url,
          docsUrl: docsResult.docsUrl
        });

        node = buildHttpFallbackNode(stepName, step.connector.app, step.connector.action, step.params, x, y, {
          method: docsResult.method,
          endpointUrl: docsResult.url,
          resolvedApiKey: options.apiKeys?.[envKey(step.connector.app)],
          extraHeaders: docsResult.requiredHeaders
        });
      } else {
        const reason = docsResult.reason;
        warnings.push(
          `Could not verify docs endpoint for '${step.connector.app}' action '${step.connector.action}': ${reason}.`
        );

        unverifiedHttpEndpoints.push({
          app: step.connector.app,
          action: step.connector.action,
          reason,
          docsUrl: docsResult.docsUrl
        });

        if (requireVerifiedEndpoints) {
          node = buildNoOpNode(
            stepName,
            {
              _builderAction: step.connector.action,
              _builderPurpose: step.purpose,
              _note: "HTTP endpoint was not docs-verified. Generation requires a verified endpoint.",
              _docsUrl: docsResult.docsUrl ?? "",
              _reason: reason
            },
            x,
            y
          );
        } else {
          warnings.push(
            `Strict endpoint verification disabled. Falling back to heuristic endpoint for '${step.connector.app}' with env key ${envKey(step.connector.app)}.`
          );
          node = buildHttpFallbackNode(stepName, step.connector.app, step.connector.action, step.params, x, y, {
            method: step.connector.httpMethod,
            endpointUrl:
              step.connector.endpointHint ??
              `https://api.${domainSlug(step.connector.app)}.com/v1/${normalizeAction(step.connector.action) || "endpoint"}`,
            resolvedApiKey: options.apiKeys?.[envKey(step.connector.app)]
          });
        }
      }
    }

    nodes.push(node);

    addConnection(connections, previousNodeName, 0, node.name, 0);
    addConnection(connections, node.name, 1, errorTerminal.name, 0);

    previousNodeName = node.name;
  }

  if (executableSteps.length > 0) {
    addConnection(connections, previousNodeName, 0, successTerminal.name, 0);
  } else {
    addConnection(connections, trigger.name, 0, successTerminal.name, 0);
  }

  nodes.push(successTerminal, errorTerminal);

  const workflow: N8nWorkflow = {
    name: plan.workflowName,
    nodes,
    connections,
    settings: {
      executionOrder: "v1"
    },
    pinData: {}
  };

  return {
    workflow,
    unresolvedApps: [...unresolvedApps],
    warnings,
    verifiedHttpEndpoints,
    unverifiedHttpEndpoints
  };
}
