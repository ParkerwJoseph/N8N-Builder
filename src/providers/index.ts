import { assertProviderKey, resolveProviderApiKey } from "../config.js";
import type { ModelProvider } from "../types.js";
import type { LlmProvider } from "./base.js";
import { AnthropicProvider } from "./anthropicProvider.js";
import { GeminiProvider } from "./geminiProvider.js";
import { OpenAiProvider } from "./openaiProvider.js";

export function getProvider(provider: ModelProvider, runtimeApiKey?: string): LlmProvider {
  const apiKey = resolveProviderApiKey(provider, runtimeApiKey);
  assertProviderKey(provider, apiKey);

  if (provider === "openai") {
    return new OpenAiProvider(apiKey);
  }
  if (provider === "anthropic") {
    return new AnthropicProvider(apiKey);
  }

  return new GeminiProvider(apiKey);
}
