import request from "supertest";
import { describe, expect, it } from "vitest";
import { endLine } from "../src/interviewer/report";
import { InterviewSession, type InterviewSessionDoc } from "../src/models/interviewSession";
import { getPart, getProblem, partCount } from "../src/problems";
import { as, clock, coding, FakeLlm, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

const problem = getProblem("largest-number");
const solution = (parts: number) => Array.from({ length: parts }, (_, i) => getPart(problem, i).reference.python).join("\n\n");

/** A text interview whose interviewer says what `onChat` returns. */
async function begin(onChat: (input: string) => string = () => "Tell me more.", withLlm = true) {
  const llm = new FakeLlm(onChat, () => ({ action: "none", say: "", nextPhase: "", reason: "" }));
  const app = makeApp(makeContext({ llm: withLlm ? llm : null, waitForBackground: true }));
  const id = (await request(app).post("/api/sessions").set(as("alice")).send({ ...coding, problemId: problem.id })).body.session.id as string;
  await request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "text", recording: false });
  const post = (path: string, body: object) => {
    clock.advance(5_000);
    return request(app).post(`/api/sessions/${id}/${path}`).set(as("alice")).send(body);
  };
  return {
    llm,
    pass: (parts: number) => post("runs", { code: solution(parts), kind: "hidden" }),
    run: (code: string) => post("runs", { code, kind: "hidden" }),
    say: async (text: string) => (await post("messages", { text })).body.lines?.[1]?.text as string,
    live: async () => (await request(app).get(`/api/sessions/${id}/live`).set(as("alice"))).body.live,
    session: async () => (await InterviewSession.findById(id).lean<InterviewSessionDoc>())!,
  };
}

describe("text chat: parts", () => {
  it("opens the next part by itself after two questions, even if the model never asks to", async () => {
    const i = await begin();
    await i.pass(1);
    await i.say("It passes."); // question 1
    await i.say("O(n) time."); // question 2
    expect((await i.session()).partIndex).toBe(0);
    await i.say("O(1) space.");
    const after = await i.session();
    expect(after.partIndex).toBe(1);
    expect(after.status).toBe("in-progress");
    expect(after.phase).toBe("approach");
    // The reply that introduces it was written knowing the new part.
    const intro = i.llm.calls.filter((c) => c.kind === "chat").at(-1)!;
    expect(intro.input).toContain("second_largest");
    expect(intro.system).toContain("They are on part 2");
  });

  it("reacts to the passing run without waiting for a message", async () => {
    const i = await begin((input) => (input.includes("hidden tests all pass") ? "[[next_part]]" : "Here's the next part."));
    await i.pass(1);
    expect((await i.live()).partIndex).toBe(1);
  });

  it("won't open the next part before the tests pass", async () => {
    const i = await begin((input) => (input.includes("can't move on yet") ? "Run the hidden tests first." : "[[next_part]]"));
    expect(await i.say("I'm finished")).toBe("Run the hidden tests first.");
    expect((await i.session()).partIndex).toBe(0);
  });

  it("lets someone who broke their passing code fix it first", async () => {
    const i = await begin();
    await i.pass(1);
    await i.say("one");
    await i.say("two");
    await i.run("def largest_number(nums):\n    return None");
    await i.say("Improving it, one moment.");
    expect((await i.session()).partIndex).toBe(0);
  });

  it("still moves on and closes without a model", async () => {
    const i = await begin(undefined, false);
    for (let part = 1; part <= partCount(problem); part++) {
      await i.pass(part);
      for (let n = 0; n < 2; n++) await i.say("ok");
      const last = await i.say("ok");
      expect(last).toMatch(part < partCount(problem) ? new RegExp(`Part ${part + 1} is on your screen`) : /feedback is on its way/);
    }
    expect((await i.session()).status).toBe("completed");
  });
});

describe("text chat: ending", () => {
  it("says goodbye and ends when the candidate asks to stop", async () => {
    const i = await begin((input) => (input.includes("can we end?") ? "Thanks for today, take care! [[end_interview]]" : "Go on."));
    expect(await i.say("can we end? i think we've done enough")).toBe("Thanks for today, take care!");
    const session = await i.session();
    expect(session.status).toBe("completed");
    expect(session.endReason).toBe("finished");
    expect(endLine(session)).toContain("chose to end it");
  });

  it("can't cut someone off mid-problem", async () => {
    const i = await begin((input) => (input.includes("The interview isn't over") ? "What's your plan?" : "Goodbye! [[end_interview]]"));
    expect(await i.say("I'd scan the list once.")).toBe("What's your plan?");
    expect((await i.session()).status).toBe("in-progress");
  });

  it("closes after the last part, and the report knows it was solved", async () => {
    const i = await begin();
    for (let part = 1; part <= partCount(problem); part++) {
      await i.pass(part);
      for (let n = 0; n < 3; n++) await i.say("It's O(n).");
    }
    const session = await i.session();
    expect(session.status).toBe("completed");
    expect(endLine(session)).toContain("every part was solved");
  });

  it("closes instead of starting a part there's no time for", async () => {
    const i = await begin();
    clock.advance(36 * 60_000);
    await i.pass(1);
    for (let n = 0; n < 3; n++) await i.say("It's O(n).");
    const session = await i.session();
    expect(session.partIndex).toBe(0);
    expect(session.status).toBe("completed");
  });
});
