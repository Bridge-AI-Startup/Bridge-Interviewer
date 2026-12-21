import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { LlmError, type Llm, type LlmRole } from "./types";

const DEFAULTS: Record<LlmRole, string> = {
  conversation: "claude-sonnet-5-5",
  director: "claude-sonnet-5-5",
  report: "claude-opus-5-5",
};

/** Effort per role: quick replies during the interview, careful work for the report. */
const EFFORT: Record<LlmRole, "low" | "medium" | "high"> = {
  conversation: "low",
  director: "low",
  report: "high",
};

/**
 * Server-side refusal fallback: if the model declines, the API retries on a
 * fallback model chosen by refusal category.
 */
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export class AnthropicLlm implements Llm {
  readonly provider = "anthropic";
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    private readonly overrides: Partial<Record<LlmRole, string>>,
  ) {
    this.client = new Anthropic({ apiKey, maxRetries: 2, timeout: 120_000 });
  }

  model(role: LlmRole): string {
    return this.overrides[role] ?? DEFAULTS[role];
  }

  async chat({ role, system, messages, maxTokens }: Parameters<Llm["chat"]>[0]): Promise<string> {
    const response = await this.client.beta.messages.create({
      ...FALLBACK,
      model: this.model(role),
      max_tokens: maxTokens,
      system,
      messages,
      output_config: { effort: EFFORT[role] },
    });
    if (response.stop_reason === "refusal") throw new LlmError("The model declined to answer.");
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();
    if (!text) throw new LlmError("The model returned no text.");
    return text;
  }

  async *chatStream({ role, system, messages, maxTokens }: Parameters<Llm["chat"]>[0]): AsyncIterable<string> {
    const stream = this.client.beta.messages.stream({
      ...FALLBACK,
      model: this.model(role),
      max_tokens: maxTokens,
      // The instructions are the same for a whole interview, so later replies read them from cache.
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages,
      output_config: { effort: EFFORT[role] },
    });
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    }
  }

  async json<T>({ role, system, prompt, schema, maxTokens }: Parameters<Llm["json"]>[0] & { schema: import("zod").ZodType<T> }): Promise<T> {
    const response = await this.client.beta.messages.parse({
      ...FALLBACK,
      model: this.model(role),
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: prompt }],
      output_config: { effort: EFFORT[role], format: betaZodOutputFormat(schema) },
    });
    if (response.stop_reason === "refusal") throw new LlmError("The model declined to answer.");
    if (response.stop_reason === "max_tokens") throw new LlmError("The model's answer was cut off.");
    if (response.parsed_output == null) throw new LlmError("The model returned no usable answer.");
    return response.parsed_output as T;
  }
}
