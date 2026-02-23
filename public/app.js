const goalInput = document.getElementById("goal");
const apiKeysInput = document.getElementById("apiKeys");
const openaiApiKeyInput = document.getElementById("openaiApiKey");
const anthropicApiKeyInput = document.getElementById("anthropicApiKey");
const geminiApiKeyInput = document.getElementById("geminiApiKey");
const generateButton = document.getElementById("generateButton");
const outputEl = document.getElementById("jsonOutput");
const metaEl = document.getElementById("meta");
const downloadButton = document.getElementById("downloadButton");
const strictNativeEl = document.getElementById("strictNativeConnectors");
const requireVerifiedEndpointsEl = document.getElementById("requireVerifiedEndpoints");

let latestWorkflow = null;

function getSelectedProviders() {
  return Array.from(document.querySelectorAll("input[type='checkbox'][value]"))
    .filter((el) => el.checked)
    .map((el) => el.value);
}

function setBusy(isBusy) {
  generateButton.disabled = isBusy;
  generateButton.textContent = isBusy ? "Generating..." : "Generate Workflow JSON";
}

function getProviderApiKeys() {
  const providerApiKeys = {};
  const openaiKey = openaiApiKeyInput.value.trim();
  const anthropicKey = anthropicApiKeyInput.value.trim();
  const geminiKey = geminiApiKeyInput.value.trim();

  if (openaiKey) {
    providerApiKeys.openai = openaiKey;
  }
  if (anthropicKey) {
    providerApiKeys.anthropic = anthropicKey;
  }
  if (geminiKey) {
    providerApiKeys.gemini = geminiKey;
  }

  return providerApiKeys;
}

function formatMeta(data) {
  const verified = data.verifiedHttpEndpoints?.length
    ? `<br>Verified HTTP Endpoints: ${data.verifiedHttpEndpoints
        .map((entry) => `${entry.method} ${entry.url}`)
        .join(" | ")}`
    : "<br>Verified HTTP Endpoints: none";
  const unverified = data.unverifiedHttpEndpoints?.length
    ? `<br>Unverified HTTP Endpoints: ${data.unverifiedHttpEndpoints
        .map((entry) => `${entry.app}/${entry.action}`)
        .join(", ")}`
    : "<br>Unverified HTTP Endpoints: none";
  const warnings = data.warnings?.length ? `<br>Warnings: ${data.warnings.join(" | ")}` : "";
  const unresolved = data.unresolvedApps?.length
    ? `<br>HTTP Fallback Apps: ${data.unresolvedApps.join(", ")}`
    : "<br>HTTP Fallback Apps: none";

  return `Mode: ${data.mode} | Winner: ${data.winner}${unresolved}${verified}${unverified}${warnings}`;
}

generateButton.addEventListener("click", async () => {
  const goal = goalInput.value.trim();
  const selectedProviders = getSelectedProviders();
  const providerApiKeys = getProviderApiKeys();
  const apiKeysRaw = apiKeysInput.value.trim();

  if (goal.length < 10) {
    outputEl.textContent = "Add a detailed goal with at least 10 characters.";
    return;
  }
  if (selectedProviders.length === 0) {
    outputEl.textContent = "Select at least one model provider.";
    return;
  }

  let apiKeys = {};
  if (apiKeysRaw) {
    try {
      apiKeys = JSON.parse(apiKeysRaw);
      if (typeof apiKeys !== "object" || Array.isArray(apiKeys) || apiKeys === null) {
        throw new Error("API keys input must be a JSON object");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid API keys JSON";
      outputEl.textContent = `Error: ${message}`;
      return;
    }
  }

  setBusy(true);
  outputEl.textContent = "Generating workflow...";
  metaEl.innerHTML = "";
  downloadButton.disabled = true;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        goal,
        selectedProviders,
        strictNativeConnectors: strictNativeEl.checked,
        requireVerifiedEndpoints: requireVerifiedEndpointsEl.checked,
        providerApiKeys,
        apiKeys
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Generation failed");
    }

    latestWorkflow = data.workflowJson;
    outputEl.textContent = JSON.stringify(data.workflowJson, null, 2);
    metaEl.innerHTML = formatMeta(data);
    downloadButton.disabled = false;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    outputEl.textContent = `Error: ${message}`;
  } finally {
    setBusy(false);
  }
});

downloadButton.addEventListener("click", () => {
  if (!latestWorkflow) {
    return;
  }

  const content = JSON.stringify(latestWorkflow, null, 2);
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${(latestWorkflow.name || "n8n-workflow").replace(/\s+/g, "-").toLowerCase()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
});
