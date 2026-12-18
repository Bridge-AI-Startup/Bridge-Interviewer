import type { z } from "zod";

export type LlmRole = "conversation" | "director" | "report";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** The small surface the app needs from a language model provider. */
export interface Llm {
  readonly provider: string;
  model(role: LlmRole): string;
  /** Plain text reply. */
  chat(input: { role: LlmRole; system: string; messages: ChatMessage[]; maxTokens: number }): Promise<string>;
  /** The same reply, piece by piece as it is written. Providers without it fall back to chat. */
  chatStream?(input: { role: LlmRole; system: string; messages: ChatMessage[]; maxTokens: number }): AsyncIterable<string>;
  /** A reply that matches the schema. Throws if the model refuses or returns nothing usable. */
  json<T>(input: {
    role: LlmRole;
    system: string;
    prompt: string;
    schema: z.ZodType<T>;
    name: string;
    maxTokens: number;
  }): Promise<T>;
}

export class LlmError extends Error {}
