import { assertProviderKey } from "../config.js";
import type { ModelProvider } from "../types.js";
import type { LlmProvider } from "./base.js";
import { AnthropicProvider } from "./anthropicProvider.js";
import { GeminiProvider } from "./geminiProvider.js";
import { OpenAiProvider } from "./openaiProvider.js";

export function getProvider(provider: ModelProvider): LlmProvider {
  assertProviderKey(provider);

  if (provider === "openai") {
    return new OpenAiProvider();
  }
  if (provider === "anthropic") {
    return new AnthropicProvider();
  }

  return new GeminiProvider();
}
