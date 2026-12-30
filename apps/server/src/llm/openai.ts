import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { LlmError, type Llm, type LlmRole } from "./types";

const DEFAULTS: Record<LlmRole, string> = {
  conversation: "gpt-6.1-terra",
  director: "gpt-6.1-terra",
  report: "gpt-6.2-sol",
};

export class OpenAiLlm implements Llm {
  readonly provider = "openai";
  private readonly client: OpenAI;

  constructor(
    apiKey: string,
    private readonly overrides: Partial<Record<LlmRole, string>>,
  ) {
    this.client = new OpenAI({ apiKey, maxRetries: 2, timeout: 120_000 });
  }

  model(role: LlmRole): string {
    return this.overrides[role] ?? DEFAULTS[role];
  }

  async chat({ role, system, messages, maxTokens }: Parameters<Llm["chat"]>[0]): Promise<string> {
    const response = await this.client.responses.create({
      model: this.model(role),
      instructions: system,
      input: messages.map((m) => ({ role: m.role, content: m.content })),
      max_output_tokens: maxTokens,
    });
    const text = response.output_text?.trim();
    if (!text) throw new LlmError("The model returned no text.");
    return text;
  }

  async *chatStream({ role, system, messages, maxTokens }: Parameters<Llm["chat"]>[0]): AsyncIterable<string> {
    const stream = await this.client.responses.create({
      model: this.model(role),
      instructions: system,
      input: messages.map((m) => ({ role: m.role, content: m.content })),
      max_output_tokens: maxTokens,
      stream: true,
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") yield event.delta;
      else if (event.type === "response.failed") throw new LlmError(event.response.error?.message ?? "The model's reply failed.");
      else if (event.type === "error") throw new LlmError(event.message);
    }
  }

  async json<T>({ role, system, prompt, schema, name, maxTokens }: Parameters<Llm["json"]>[0] & { schema: z.ZodType<T> }): Promise<T> {
    const response = await this.client.responses.parse({
      model: this.model(role),
      instructions: system,
      input: prompt,
      text: { format: zodTextFormat(schema as z.ZodType, name) },
      max_output_tokens: maxTokens,
    });
    if (response.output_parsed == null) throw new LlmError("The model returned no usable answer.");
    return response.output_parsed as T;
  }
}
