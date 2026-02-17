import { developerDocsCatalog, type EndpointDocTemplate, type HttpMethod } from "../catalog/developerDocsCatalog.js";

export interface EndpointVerificationRequest {
  app: string;
  action: string;
}

export interface EndpointVerificationResult {
  verified: boolean;
  app: string;
  action: string;
  method?: string;
  url?: string;
  docsUrl?: string;
  requiredHeaders?: Record<string, string>;
  reason: string;
}

const docsCache = new Map<string, Promise<string>>();

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function actionMatches(action: string, alias: string): boolean {
  const normalizedAction = normalize(action);
  const normalizedAlias = normalize(alias);
  return (
    normalizedAction === normalizedAlias ||
    normalizedAction.includes(normalizedAlias) ||
    normalizedAlias.includes(normalizedAction)
  );
}

function findTemplate(app: string, action: string): EndpointDocTemplate | undefined {
  const normalizedApp = normalize(app);

  const appEntry = developerDocsCatalog.find((entry) => {
    return entry.appAliases.some((alias) => normalize(alias) === normalizedApp);
  });

  if (!appEntry) {
    return undefined;
  }

  return appEntry.endpointTemplates.find((template) => {
    return template.actionAliases.some((alias) => actionMatches(action, alias));
  });
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<string> {
  if (docsCache.has(url)) {
    return docsCache.get(url)!;
  }

  const promise = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "n8n-workflow-pro-builder-docs-verifier/1.0"
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.text();
    } finally {
      clearTimeout(timeout);
    }
  })();

  docsCache.set(url, promise);
  return promise;
}

function containsEvidence(docText: string, snippets: string[]): boolean {
  const normalizedDoc = docText.toLowerCase();
  return snippets.every((snippet) => normalizedDoc.includes(snippet.toLowerCase()));
}

function extractMethodAndPath(docText: string): { method: HttpMethod; path: string } | undefined {
  const methodPathRegex =
    /badge\s+badge--[^"]*">\s*(GET|POST|PUT|PATCH|DELETE)\s*<\/span>\s*<h2[^>]*>\s*([^<\s]+)\s*<\/h2>/i;
  const match = docText.match(methodPathRegex);
  if (!match) {
    return undefined;
  }

  const method = match[1].toUpperCase() as HttpMethod;
  const path = match[2];
  if (!path.startsWith("/")) {
    return undefined;
  }

  return { method, path };
}

export async function verifyEndpointFromDocs(request: EndpointVerificationRequest): Promise<EndpointVerificationResult> {
  const template = findTemplate(request.app, request.action);
  if (!template) {
    return {
      verified: false,
      app: request.app,
      action: request.action,
      reason: "No official developer-doc template is registered for this app/action (add mapping in developerDocsCatalog.ts)"
    };
  }

  try {
    const docText = await fetchWithTimeout(template.docsUrl);
    if (!containsEvidence(docText, template.evidenceSnippets)) {
      return {
        verified: false,
        app: request.app,
        action: request.action,
        docsUrl: template.docsUrl,
        reason: "Developer docs page did not match expected endpoint evidence"
      };
    }

    const extracted = extractMethodAndPath(docText);
    const templateUrl = new URL(template.url);
    let resolvedMethod = template.method;
    let resolvedUrl = template.url;

    if (extracted) {
      resolvedMethod = extracted.method;
      resolvedUrl = new URL(extracted.path, `${templateUrl.protocol}//${templateUrl.host}`).toString();

      const normalizedTemplatePath = templateUrl.pathname.replace(/\/+$/, "");
      const normalizedExtractedPath = extracted.path.replace(/\/+$/, "");
      if (normalizedTemplatePath !== normalizedExtractedPath) {
        return {
          verified: false,
          app: request.app,
          action: request.action,
          docsUrl: template.docsUrl,
          reason: `Docs endpoint path changed (expected ${templateUrl.pathname}, found ${extracted.path})`
        };
      }
    }

    return {
      verified: true,
      app: request.app,
      action: request.action,
      method: resolvedMethod,
      url: resolvedUrl,
      docsUrl: template.docsUrl,
      requiredHeaders: template.requiredHeaders,
      reason: "Verified against official developer docs"
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown docs lookup error";
    return {
      verified: false,
      app: request.app,
      action: request.action,
      docsUrl: template.docsUrl,
      reason: `Failed to fetch developer docs (${message})`
    };
  }
}
