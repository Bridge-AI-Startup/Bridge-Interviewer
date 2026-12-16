import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewEvent } from "../src/models/interviewEvent";
import { InterviewSession } from "../src/models/interviewSession";
import { getProblem } from "../src/problems";
import { sweepExpired } from "../src/services/live";
import { as, clock, coding, FakeLlm, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

type Decision = { action: string; say: string; nextPhase: string; reason: string };
const none: Decision = { action: "none", say: "", nextPhase: "", reason: "" };

function setup(channel: "voice" | "text", decisions: Decision[] = [], withLlm = true) {
  const queue = [...decisions];
  const llm = new FakeLlm(
    () => "Sure, let's keep going.",
    () => queue.shift() ?? none,
  );
  const ctx = makeContext({ voice: new FakeVoice(), llm: withLlm ? llm : null, waitForBackground: true });
  const app = makeApp(ctx);
  const begin = async (uid = "alice") => {
    const id = (await request(app).post("/api/sessions").set(as(uid)).send(coding)).body.session.id as string;
    const res = await request(app).post(`/api/sessions/${id}/start`).set(as(uid)).send({ channel, recording: false });
    return { id, problem: getProblem(res.body.session.problem.id) };
  };
  const live = async (id: string, uid = "alice") => (await request(app).get(`/api/sessions/${id}/live`).set(as(uid))).body.live;
  const ack = (id: string, moveId: string, delivered = true) =>
    request(app).post(`/api/sessions/${id}/moves/${moveId}/ack`).set(as("alice")).send({ delivered });
  return { app, llm, ctx, begin, live, ack };
}

describe("time", () => {
  it("warns at ten minutes left, once", async () => {
    const { begin, live, ack } = setup("voice");
    const { id } = await begin();
    expect((await live(id)).pendingMove).toBeNull();
    clock.advance(31 * 60_000);
    const state = await live(id);
    expect(state.pendingMove).toMatchObject({ kind: "time", urgent: false });
    expect(state.pendingMove.say).toMatch(/ten minutes/);
    expect((await ack(id, state.pendingMove.id)).body.applied).toBe(true);
    expect((await ack(id, state.pendingMove.id)).body.applied).toBe(false);
    clock.advance(10_000);
    expect((await live(id)).pendingMove).toBeNull();
  });

  it("forces wrap-up with three minutes left", async () => {
    const { begin, live } = setup("voice");
    const { id } = await begin();
    clock.advance(37 * 60_000 + 5_000);
    const state = await live(id);
    expect(state.phase).toBe("wrap-up");
    expect(state.pendingMove).toMatchObject({ kind: "time", urgent: true });
  });

  it("ends the interview at the deadline even if nobody is watching", async () => {
    const { begin, ctx } = setup("voice");
    const { id } = await begin();
    clock.advance(40 * 60_000 + 1);
    expect(await sweepExpired(ctx)).toBe(1);
    const session = await InterviewSession.findById(id);
    expect(session!.status).toBe("completed");
    expect(session!.endReason).toBe("time");
  });
});

describe("hints", () => {
  it("gives three escalating hints, then no more", async () => {
    const { app, begin, live } = setup("voice");
    const { id, problem } = await begin();
    const texts = [];
    for (let i = 0; i < 4; i++) {
      texts.push((await request(app).post(`/api/sessions/${id}/hints`).set(as("alice")).send({ reason: "stuck" })).body.hint);
    }
    expect(texts.map((h) => h.level)).toEqual([1, 2, 3, null]);
    expect(texts[0].text).toBe(problem.hints[0]);
    expect(texts[2].text).toBe(problem.hints[2]);
    expect(texts[3].remaining).toBe(0);
    expect((await live(id)).hintsUsed).toBe(3);
    expect(await InterviewEvent.countDocuments({ type: "hint" })).toBe(3);
  });

  it("in text mode, the interviewer gives the hint in its own words", async () => {
    const { app, llm, begin } = setup("text");
    const { id, problem } = await begin();
    const res = await request(app).post(`/api/sessions/${id}/hints`).set(as("alice")).send({});
    expect(res.body.lines).toHaveLength(1);
    expect(llm.calls.at(-1)!.input).toContain(problem.hints[0]);
  });

  it("can't take hints from someone else's interview", async () => {
    const { app, begin } = setup("voice");
    const { id } = await begin();
    expect((await request(app).post(`/api/sessions/${id}/hints`).set(as("bob")).send({})).status).toBe(404);
  });
});

describe("director", () => {
  it("reacts to a test run and moves on when a phase is done", async () => {
    const { app, llm, begin, live, ack } = setup("voice", [
      { action: "advance-phase", nextPhase: "clarify", say: "Move on to clarifying questions.", reason: "intro done" },
    ]);
    const { id, problem } = await begin();
    clock.advance(60_000);
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    const state = await live(id);
    const call = llm.calls.find((c) => c.kind === "json")!;
    expect(call.role).toBe("director");
    expect(call.input).toContain("<candidate_code>");
    expect(call.input).toMatch(/Ran example tests: \d+ of \d+ passed/);
    expect(state.pendingMove).toMatchObject({ kind: "phase", phase: "clarify" });
    expect(state.phase).toBe("intro");
    await ack(id, state.pendingMove.id);
    expect((await live(id)).phase).toBe("clarify");
    const change = await InterviewEvent.findOne({ type: "phase-change", "data.to": "clarify" });
    expect(change!.data.by).toBe("director");
  });

  it("ignores a move back to an earlier phase", async () => {
    const { app, begin, live } = setup("voice", [{ action: "advance-phase", nextPhase: "intro", say: "Go back.", reason: "" }]);
    const { id, problem } = await begin();
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    expect((await live(id)).pendingMove).toBeNull();
  });

  it("won't jump to wrap-up early", async () => {
    const { app, begin, live } = setup("voice", [{ action: "advance-phase", nextPhase: "wrap-up", say: "Close out.", reason: "done" }]);
    const { id, problem } = await begin();
    clock.advance(20 * 60_000);
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    expect((await live(id)).pendingMove).toBeNull();
  });

  it("runs at most every 45 seconds", async () => {
    const { app, llm, begin, live } = setup("voice", [none, none, none]);
    const { id, problem } = await begin();
    const run = () => request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    await run();
    await live(id);
    clock.advance(10_000);
    await run();
    await live(id);
    expect(llm.calls.filter((c) => c.kind === "json")).toHaveLength(1);
    clock.advance(40_000);
    await live(id);
    expect(llm.calls.filter((c) => c.kind === "json")).toHaveLength(2);
  });

  it("offers a hint, which counts once delivered", async () => {
    const { app, begin, live, ack } = setup("voice", [{ action: "offer-hint", nextPhase: "", say: "Offer a nudge.", reason: "failing runs" }]);
    const { id } = await begin();
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: "def x(): pass", kind: "examples" });
    const state = await live(id);
    expect(state.pendingMove).toMatchObject({ kind: "hint", hintLevel: 1 });
    await ack(id, state.pendingMove.id);
    expect((await live(id)).hintsUsed).toBe(1);
  });

  it("drops a move without applying it", async () => {
    const { app, begin, live, ack } = setup("voice", [{ action: "offer-hint", nextPhase: "", say: "Offer a nudge.", reason: "" }]);
    const { id } = await begin();
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: "x", kind: "examples" });
    const state = await live(id);
    await ack(id, state.pendingMove.id, false);
    expect((await live(id)).hintsUsed).toBe(0);
  });

  it("in text mode, delivers moves as interviewer messages", async () => {
    const { app, begin, live } = setup("text", [{ action: "advance-phase", nextPhase: "clarify", say: "Ask what questions they have.", reason: "" }]);
    const { id, problem } = await begin();
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    await live(id);
    const state = await live(id);
    expect(state.phase).toBe("clarify");
    expect(state.pendingMove).toBeNull();
    expect(state.transcriptCount).toBe(2);
  });

  it("works without an LLM: moves on from an overlong phase, checks in after silence", async () => {
    const { begin, live, ack } = setup("voice", [], false);
    const { id } = await begin();
    clock.advance(3 * 60_000 + 1000);
    let state = await live(id);
    expect(state.pendingMove).toMatchObject({ kind: "phase", phase: "clarify" });
    await ack(id, state.pendingMove.id);
    clock.advance(3 * 60_000 + 1000);
    await InterviewSession.updateOne({ _id: id }, { $set: { "director.phaseStartedAt": clock.now() } });
    state = await live(id);
    expect(state.pendingMove).toMatchObject({ kind: "say" });
    expect(state.pendingMove.say).toMatch(/Check in/);
  });
});
