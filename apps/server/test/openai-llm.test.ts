import { describe, expect, it } from "vitest";
import { OpenAiLlm } from "../src/llm/openai";
import { LlmError } from "../src/llm/types";

type Event = Record<string, unknown>;

/** An OpenAiLlm whose client replays the given stream events and records what it was asked. */
const llmReplaying = (events: Event[]) => {
  const llm = new OpenAiLlm("test-key", { conversation: "test-model" });
  const asked: Event[] = [];
  (llm as unknown as { client: unknown }).client = {
    responses: {
      create: async (body: Event) => {
        asked.push(body);
        return (async function* () {
          yield* events;
        })();
      },
    },
  };
  return { llm, asked };
};

const input = { role: "conversation" as const, system: "Be brief.", messages: [{ role: "user" as const, content: "Hi" }], maxTokens: 50 };

describe("OpenAI streamed replies", () => {
  it("yields the text piece by piece and skips other events", async () => {
    const { llm, asked } = llmReplaying([
      { type: "response.created" },
      { type: "response.output_text.delta", delta: "Good " },
      { type: "response.output_text.delta", delta: "start." },
      { type: "response.completed" },
    ]);
    const pieces: string[] = [];
    for await (const piece of llm.chatStream(input)) pieces.push(piece);
    expect(pieces).toEqual(["Good ", "start."]);
    expect(asked[0]).toMatchObject({ model: "test-model", instructions: "Be brief.", stream: true, max_output_tokens: 50 });
  });

  it("throws when the reply fails part way", async () => {
    const { llm } = llmReplaying([
      { type: "response.output_text.delta", delta: "Good " },
      { type: "response.failed", response: { error: { message: "server overloaded" } } },
    ]);
    const read = async () => {
      for await (const _ of llm.chatStream(input)) void _;
    };
    await expect(read()).rejects.toThrow(LlmError);
  });
});
