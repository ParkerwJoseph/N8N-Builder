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

export function assertProviderKey(provider: "openai" | "anthropic" | "gemini"): void {
  if (provider === "openai" && !config.openaiApiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }
  if (provider === "anthropic" && !config.anthropicApiKey) {
    throw new Error("ANTHROPIC_API_KEY is missing");
  }
  if (provider === "gemini" && !config.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }
}
