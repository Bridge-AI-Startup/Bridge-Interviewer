import type { Config } from "../config";
import { AnthropicLlm } from "./anthropic";
import { OpenAiLlm } from "./openai";
import type { Llm, LlmRole } from "./types";

export type { ChatMessage, Llm, LlmRole } from "./types";
export { LlmError } from "./types";

/** Picks the provider from the config. Returns null when there is none. */
export function createLlm(config: Config): Llm | null {
  const overrides: Partial<Record<LlmRole, string>> = {};
  if (config.DIRECTOR_MODEL) overrides.director = overrides.conversation = config.DIRECTOR_MODEL;
  if (config.REPORT_MODEL) overrides.report = config.REPORT_MODEL;

  const provider =
    config.LLM_PROVIDER === "auto"
      ? config.ANTHROPIC_API_KEY
        ? "anthropic"
        : config.OPENAI_API_KEY
          ? "openai"
          : "none"
      : config.LLM_PROVIDER;

  if (provider === "anthropic") {
    if (!config.ANTHROPIC_API_KEY) throw new Error("LLM_PROVIDER=anthropic needs ANTHROPIC_API_KEY");
    return new AnthropicLlm(config.ANTHROPIC_API_KEY, overrides);
  }
  if (provider === "openai") {
    if (!config.OPENAI_API_KEY) throw new Error("LLM_PROVIDER=openai needs OPENAI_API_KEY");
    return new OpenAiLlm(config.OPENAI_API_KEY, overrides);
  }
  return null;
}
