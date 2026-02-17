import type { N8nWorkflow } from "../types.js";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const knownTriggerTypes = new Set<string>([
  "n8n-nodes-base.manualTrigger",
  "n8n-nodes-base.scheduleTrigger",
  "n8n-nodes-base.webhook",
  "n8n-nodes-base.emailReadImap",
  "n8n-nodes-base.telegramTrigger",
  "n8n-nodes-base.slackTrigger"
]);

export function validateN8nWorkflow(workflow: N8nWorkflow): ValidationResult {
  const errors: string[] = [];

  if (!workflow.name?.trim()) {
    errors.push("Workflow name is required");
  }

  if (!Array.isArray(workflow.nodes) || workflow.nodes.length === 0) {
    errors.push("Workflow must include at least one node");
  }

  const nodeNames = new Set<string>();
  const nodeIds = new Set<string>();

  for (const node of workflow.nodes) {
    if (!node.id) {
      errors.push("Every node requires an id");
    }
    if (!node.name) {
      errors.push("Every node requires a name");
    }
    if (!node.type) {
      errors.push(`Node '${node.name}' is missing type`);
    }
    if (nodeNames.has(node.name)) {
      errors.push(`Duplicate node name found: '${node.name}'`);
    }
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node id found: '${node.id}'`);
    }

    nodeNames.add(node.name);
    nodeIds.add(node.id);
  }

  for (const [sourceNodeName, mapping] of Object.entries(workflow.connections)) {
    if (!nodeNames.has(sourceNodeName)) {
      errors.push(`Connection source node does not exist: '${sourceNodeName}'`);
      continue;
    }

    for (const outputArray of mapping.main) {
      if (!outputArray) {
        continue;
      }

      for (const target of outputArray) {
        if (!nodeNames.has(target.node)) {
          errors.push(`Connection target node does not exist: '${target.node}'`);
        }
        if (target.type !== "main") {
          errors.push(`Invalid connection type '${target.type}' on '${sourceNodeName}'`);
        }
      }
    }
  }

  const hasTrigger = workflow.nodes.some((node) => {
    return knownTriggerTypes.has(node.type) || node.type.includes("Trigger");
  });
  if (!hasTrigger) {
    errors.push("Workflow must include at least one trigger node");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
