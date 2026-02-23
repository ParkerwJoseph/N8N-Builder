export type ModelProvider = "openai" | "anthropic" | "gemini";

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface GenerateRequest {
  goal: string;
  selectedProviders: ModelProvider[];
  strictNativeConnectors?: boolean;
  requireVerifiedEndpoints?: boolean;
  providerApiKeys?: Partial<Record<ModelProvider, string>>;
  apiKeys?: Record<string, string>;
}

export interface PlannerConnectorHint {
  app: string;
  action: string;
  details?: string;
  httpMethod?: string;
  endpointHint?: string;
}

export interface PlannedStep {
  id: string;
  title: string;
  purpose: string;
  connector: PlannerConnectorHint;
  params: Record<string, JsonValue>;
}

export interface WorkflowPlan {
  workflowName: string;
  summary: string;
  triggerDescription: string;
  steps: PlannedStep[];
  errorStrategy: string;
}

export interface ProviderOutput {
  provider: ModelProvider;
  rawText: string;
  plan: WorkflowPlan;
}

export interface N8nNode {
  id: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
  parameters: Record<string, unknown>;
  onError?: "continueErrorOutput" | "continueRegularOutput" | "stopWorkflow";
  credentials?: Record<string, unknown>;
}

export interface N8nConnectionTarget {
  node: string;
  type: "main";
  index: number;
}

export interface N8nConnections {
  [nodeName: string]: {
    main: N8nConnectionTarget[][];
  };
}

export interface N8nWorkflow {
  name: string;
  nodes: N8nNode[];
  connections: N8nConnections;
  settings: {
    executionOrder: "v1";
  };
  pinData: Record<string, unknown>;
}

export interface VerifiedHttpEndpoint {
  app: string;
  action: string;
  method: string;
  url: string;
  docsUrl: string;
}

export interface UnverifiedHttpEndpoint {
  app: string;
  action: string;
  reason: string;
  docsUrl?: string;
}

export interface GenerationResult {
  mode: "single" | "ensemble";
  selectedProviders: ModelProvider[];
  winner: ModelProvider;
  plannerOutputs: ProviderOutput[];
  unresolvedApps: string[];
  verifiedHttpEndpoints: VerifiedHttpEndpoint[];
  unverifiedHttpEndpoints: UnverifiedHttpEndpoint[];
  warnings: string[];
  workflow: N8nWorkflow;
}
