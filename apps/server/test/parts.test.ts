import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewEvent } from "../src/models/interviewEvent";
import { getPart, getProblem, STARTER_PROBLEM_ID } from "../src/problems";
import { MIN_PART_MS } from "../src/services/parts";
import { createVoiceLlmApp, untilMarker } from "../src/services/voiceLlm";
import { as, clock, coding, FakeLlm, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

const SECRET = "voice-llm-test-secret";
const problem = getProblem(STARTER_PROBLEM_ID);
const one = getPart(problem, 0).reference.python;
const two = getPart(problem, 1).reference.python;

type App = ReturnType<typeof makeApp>;

async function begin(app: App, engine: "agent" | "server") {
  const id = (await request(app).post("/api/sessions").set(as("alice")).send({ ...coding, problemId: "largest-number" })).body.session.id as string;
  await request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "voice", recording: false, engine });
  return id;
}

const run = (app: App, id: string, code: string, kind: "examples" | "hidden" = "hidden") =>
  request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code, kind });
const next = (app: App, id: string) => request(app).post(`/api/sessions/${id}/next-part`).set(as("alice")).send({});
const live = async (app: App, id: string) => (await request(app).get(`/api/sessions/${id}/live`).set(as("alice"))).body.live;

async function* pieces(...parts: string[]) {
  for (const p of parts) yield p;
}
async function collect(stream: AsyncIterable<string>) {
  let text = "";
  for await (const piece of stream) text += piece;
  return text;
}

describe("moving between parts", () => {
  it("won't move on before the current part passes its hidden tests", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice() }));
    const id = await begin(app, "agent");
    const early = await next(app, id);
    expect(early.body.result.advanced).toBe(false);
    expect(early.body.result.text).toContain("haven't all passed");

    // Passing the examples is not enough.
    await run(app, id, one, "examples");
    expect((await next(app, id)).body.result.advanced).toBe(false);
    expect((await live(app, id)).partIndex).toBe(0);
  });

  it("moves on once it passes, and the screen, tests and interviewer all follow", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice() }));
    const id = await begin(app, "agent");
    expect((await run(app, id, one)).body.run.passed).toBe(8);

    await request(app).post(`/api/sessions/${id}/board`).set(as("alice")).send({ text: "4 9 2" });
    const moved = await next(app, id);
    expect(moved.body.result.advanced).toBe(true);
    // The example on the board was for the finished part, so it is cleared.
    expect((await live(app, id)).board).toEqual({ shown: "", version: 2 });
    expect(moved.body.result.text).toContain("Part 2: Second Largest");
    expect(moved.body.result.text).toContain("second_largest(nums)");
    expect(moved.body.result.text).not.toContain("largest_k");
    expect(moved.body.session.partIndex).toBe(1);
    expect(moved.body.session.parts).toEqual([{ passed: true }, { passed: false }]);
    expect(moved.body.session.problem.parts.map((p: { title: string }) => p.title)).toEqual(["Largest Number", "Second Largest"]);
    expect((await live(app, id)).partIndex).toBe(1);

    // The same code now runs against part two's tests, where its function is missing.
    const missing = await run(app, id, one);
    expect(missing.body.run.part).toBe(1);
    expect(missing.body.run.loadError).toContain("second_largest");

    const work = await request(app).get(`/api/sessions/${id}/work`).set(as("alice"));
    expect(work.body.work).toContain("Current part: 2 (Second Largest)");
    expect(work.body.work).toContain("not all passed yet");

    const both = await run(app, id, `${one}\n\n${two}`);
    expect(both.body.run.passed).toBe(both.body.run.total);
    expect((await next(app, id)).body.result.text).toContain("Part 3: Top K");
    const last = await next(app, id);
    expect(last.body.result.advanced).toBe(false);
    expect(await InterviewEvent.countDocuments({ sessionId: id, type: "part-change" })).toBe(2);
  });

  it("tells the interviewer once when a part passes, and never starts a part with little time left", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), waitForBackground: true }));
    const id = await begin(app, "agent");
    clock.advance(1000);
    await run(app, id, one);
    const told = (await live(app, id)).pendingMove;
    expect(told.say).toContain("Part 1's hidden tests all pass");
    expect(told.say).toContain("move on to the next part");
    await request(app).post(`/api/sessions/${id}/moves/${told.id}/ack`).set(as("alice")).send({ delivered: true });

    clock.advance(5000);
    await run(app, id, one);
    expect((await live(app, id)).pendingMove).toBeNull();

    clock.advance(40 * 60_000 - MIN_PART_MS);
    const late = await next(app, id);
    expect(late.body.result.advanced).toBe(false);
    expect(late.body.result.text).toContain("Too little time");
  });

  it("grades the part the candidate is on, without lowering the score for an unfinished follow-up", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), waitForBackground: true }));
    const id = await begin(app, "agent");
    await run(app, id, one);
    await next(app, id);
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    const ended = await request(app).get(`/api/sessions/${id}`).set(as("alice"));
    const correctness = ended.body.session.report.data.scores.find((s: { rubricId: string }) => s.rubricId === "correctness");
    expect(correctness.score).toBe(5);
    expect(correctness.summary).toContain("You passed part 1");
    expect(correctness.summary).toContain("Part 2 wasn't finished");
  });
});

describe("server-led: the interviewer's signal to move on", () => {
  it("passes words through and stops at the signal, even when it arrives in pieces", async () => {
    const seen = { marker: false, said: "" };
    expect(await collect(untilMarker(pieces("Nice work. ", "Let's go further. [[next", "_part]] ignored"), seen))).toBe("Nice work. Let's go further. ");
    expect(seen.marker).toBe(true);

    const plain = { marker: false, said: "" };
    expect(await collect(untilMarker(pieces("See line [", "[2]] there"), plain))).toBe("See line [[2]] there");
    expect(plain.marker).toBe(false);
  });

  it("switches the part and has the interviewer introduce it in the same reply", async () => {
    const llm = new FakeLlm((input) => (input.includes("Part 2: Second Largest") ? "Now find the second largest value." : "[[next_part]]"));
    const ctx = makeContext({ voice: new FakeVoice(), llm });
    const app = makeApp(ctx);
    const replies = createVoiceLlmApp(ctx, SECRET);
    const id = await begin(app, "server");
    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    const ask = () =>
      request(replies)
        .post("/chat/completions")
        .set("Authorization", `Bearer ${SECRET}`)
        .send({ messages: [{ role: "user", content: "That's O of n time." }], elevenlabs_extra_body: token.body.extraBody });

    // Before the part passes the signal is refused, and nothing changes on screen.
    const early = await ask();
    expect(early.text).not.toContain("next_part");
    expect((await live(app, id)).partIndex).toBe(0);
    expect(llm.calls.at(-1)!.input).toContain("You can't move on yet");

    await run(app, id, one);
    const reply = await ask();
    expect(reply.text).toContain("Now find the second largest value.");
    expect(reply.text).not.toContain("next_part");
    expect((await live(app, id)).partIndex).toBe(1);
    expect(llm.calls.at(-1)!.system).toContain("Current part, part 2: Second Largest");
  });
});
