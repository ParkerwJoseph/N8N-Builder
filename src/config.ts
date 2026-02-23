import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 3000),
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-20250514",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-pro"
};

export function resolveProviderApiKey(
  provider: "openai" | "anthropic" | "gemini",
  runtimeApiKey?: string
): string {
  if (runtimeApiKey?.trim()) {
    return runtimeApiKey.trim();
  }
  if (provider === "openai") {
    return config.openaiApiKey;
  }
  if (provider === "anthropic") {
    return config.anthropicApiKey;
  }
  return config.geminiApiKey;
}

export function assertProviderKey(provider: "openai" | "anthropic" | "gemini", apiKey: string): void {
  if (apiKey) {
    return;
  }

  if (provider === "openai") {
    throw new Error("OpenAI API key is missing. Provide OPENAI_API_KEY in .env or send providerApiKeys.openai in the request.");
  }
  if (provider === "anthropic") {
    throw new Error(
      "Anthropic API key is missing. Provide ANTHROPIC_API_KEY in .env or send providerApiKeys.anthropic in the request."
    );
  }

  throw new Error("Gemini API key is missing. Provide GEMINI_API_KEY in .env or send providerApiKeys.gemini in the request.");
}
