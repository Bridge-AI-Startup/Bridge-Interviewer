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
  /** Replies with whatever `reply` holds at the time. */
  const scripted = async () => {
    const script = { reply: "Tell me more." };
    const i = await begin((input) => (input.includes("screen now shows the next part") ? "Now the second largest." : script.reply));
    return { ...i, answer: (reply: string, text = "Here's my answer.") => ((script.reply = reply), i.say(text)) };
  };
  const sections = async (i: { session: () => Promise<InterviewSessionDoc> }) => (await i.session()).parts![0]!.sections!;

  it("opens the next part only once testing and complexity are both finished", async () => {
    const i = await scripted();
    await i.pass(1);
    // However many questions are asked, and even if the model tries, an unfinished section holds the part.
    for (let n = 0; n < 4; n++) await i.answer("[[partial:testing]] What about an empty list?");
    await i.answer("[[next_part]]");
    expect((await i.session()).partIndex).toBe(0);
    expect(i.llm.calls.at(-1)!.input).toContain("still to finish: testing and complexity");

    expect(await i.answer("[[covered:testing]] That covers testing. What's the time and space complexity?")).toBe("That covers testing. What's the time and space complexity?");
    expect(await sections(i)).toEqual({ testing: "covered", complexity: "open" });
    expect(await i.answer("[[covered:complexity]] That covers this part. [[next_part]]")).toBe("That covers this part.\nNow the second largest.");
    const after = await i.session();
    expect(after.partIndex).toBe(1);
    expect(after.phase).toBe("approach");
    expect(after.parts![1]!.sections).toEqual({ testing: "open", complexity: "open" });
    expect(i.llm.calls.filter((c) => c.kind === "chat").at(-1)!.system).toContain("They are on part 2");
  });

  it("finishes one section per reply, and doesn't move on while its question is unanswered", async () => {
    const i = await scripted();
    await i.pass(1);
    await i.answer("[[covered:testing]][[covered:complexity]] All done. [[next_part]]");
    expect(await sections(i)).toEqual({ testing: "covered", complexity: "open" });
    expect((await i.session()).partIndex).toBe(0);
    // What went wrong in the first spoken interview: it asked for one more case, then moved on.
    expect(await i.answer("[[covered:complexity]] What does it return for one item? [[next_part]]")).toBe("What does it return for one item?");
    expect((await i.session()).partIndex).toBe(0);
  });

  it("leaves a section incomplete only when the candidate confirms, and it can still be covered later", async () => {
    const i = await scripted();
    await i.pass(1);
    const question = "Do you want to leave testing incomplete and move on?";
    expect(await i.answer("[[incomplete:testing]] Sure, let's move on.", "Skip testing.")).toBe(question);
    expect((await sections(i)).testing).toBe("open");
    // They said no, so it carries on; a later signal needs the question again.
    await i.answer("Okay, which case first?", "No, let me try one.");
    expect(await i.answer("[[incomplete:testing]] Moving on.")).toBe(question);
    await i.answer("[[incomplete:testing]] Let's talk about complexity.", "Yes.");
    expect((await sections(i)).testing).toBe("incomplete");
    await i.answer("[[covered:complexity]] That covers complexity. [[next_part]]");
    expect((await i.session()).partIndex).toBe(1);
    await i.answer("[[covered:testing:1]] Good, that covers testing part 1.", "Back to testing part 1: an empty list raises.");
    const parts = (await i.session()).parts!;
    expect(parts.map((p) => p.sections!.testing)).toEqual(["covered", "open"]);
  });

  it("a reply that is only a signal still gets words", async () => {
    const i = await begin((input) => (input.includes("Your signal is recorded") ? "What's the complexity?" : "[[covered:testing]]"));
    await i.pass(1);
    expect(await i.say("An empty list raises.")).toBe("What's the complexity?");
  });

  it("reacts to the passing run without waiting for a message", async () => {
    const i = await begin((input) =>
      input.includes("screen now shows the next part")
        ? "Here's the next part."
        : input.includes("hidden tests all pass")
          ? "That's part one done. [[next_part]]"
          : input.includes("Cases")
            ? "[[covered:testing]] Good."
            : "[[covered:complexity]] Good.",
    );
    // Both sections were finished while they talked, before the tests passed.
    await i.say("It's O(n).");
    await i.say("Cases: one item, all negative.");
    expect((await i.session()).partIndex).toBe(0);
    await i.pass(1);
    expect((await i.live()).partIndex).toBe(1);
  });

  it("won't open the next part before the tests pass", async () => {
    const i = await begin((input) => (input.includes("can't move on yet") ? "Run the hidden tests first." : "[[next_part]]"));
    expect(await i.say("I'm finished")).toBe("Run the hidden tests first.");
    expect((await i.session()).partIndex).toBe(0);
  });

  it("without a model, lets someone who broke their passing code fix it first", async () => {
    const i = await begin(undefined, false);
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

  it("closes after the last part only when its sections are finished, and the report knows it was solved", async () => {
    const i = await begin((input) => (input.includes("The interview isn't over") ? "What's the complexity?" : (reply ?? "Go on.")));
    let reply: string | undefined;
    for (let part = 1; part <= partCount(problem); part++) {
      await i.pass(part);
      reply = "Goodbye! [[end_interview]]";
      if (part === partCount(problem)) expect(await i.say("It works.")).toBe("What's the complexity?");
      reply = "[[covered:testing]] Good.";
      await i.say("An empty list.");
      reply = `[[covered:complexity]] Good. ${part < partCount(problem) ? "[[next_part]]" : "[[end_interview]]"}`;
      await i.say("It's O(n).");
    }
    const session = await i.session();
    expect(session.status).toBe("completed");
    expect(endLine(session)).toContain("every part was solved");
  });

  it("closes instead of starting a part there's no time for", async () => {
    const i = await begin(undefined, false);
    clock.advance(36 * 60_000);
    await i.pass(1);
    for (let n = 0; n < 3; n++) await i.say("It's O(n).");
    const session = await i.session();
    expect(session.partIndex).toBe(0);
    expect(session.status).toBe("completed");
  });
});
