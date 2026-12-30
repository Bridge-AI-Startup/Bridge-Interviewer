import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewEvent } from "../src/models/interviewEvent";
import { NUDGE_GAP_MS, STALL_MS } from "../src/services/live";
import { createVoiceLlmApp, readSessionToken, sessionToken, toReplyMessages } from "../src/services/voiceLlm";
import { as, clock, coding, FakeLlm, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

const SECRET = "voice-llm-test-secret";

async function begin(app: ReturnType<typeof makeApp>, engine: "agent" | "server") {
  const id = (await request(app).post("/api/sessions").set(as("alice")).send({ ...coding, problemId: "largest-number" })).body.session.id as string;
  const res = await request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "voice", recording: false, engine });
  return { id, res };
}

const save = (app: ReturnType<typeof makeApp>, id: string, code: string) =>
  request(app).post(`/api/sessions/${id}/code`).set(as("alice")).send({ code });

const snapshots = (id: string) => InterviewEvent.countDocuments({ sessionId: id, type: "code-snapshot" });

describe("the record", () => {
  it("keeps the code current on every save, and logs a copy at most every few seconds", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice() }));
    const { id } = await begin(app, "agent");
    await save(app, id, "def a(): pass");
    clock.advance(600);
    await save(app, id, "def a():\n    return 1");
    expect(await snapshots(id)).toBe(1);

    const work = await request(app).get(`/api/sessions/${id}/work`).set(as("alice"));
    expect(work.body.work).toContain("1  def a():");
    expect(work.body.work).toContain("2      return 1");
    expect(work.body.work).toContain("Latest test run: none yet");

    // The copy that was skipped is logged once the gap has passed, and when the interview ends.
    clock.advance(6000);
    await request(app).get(`/api/sessions/${id}/live`).set(as("alice"));
    expect(await snapshots(id)).toBe(2);
  });

  it("logs the last code when the interview ends", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), waitForBackground: true }));
    const { id } = await begin(app, "agent");
    await save(app, id, "def a(): pass");
    clock.advance(600);
    await save(app, id, "def a(): return 2");
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    const last = await InterviewEvent.findOne({ sessionId: id, type: "code-snapshot" }).sort({ _id: -1 }).lean();
    expect((last!.data as { code: string }).code).toBe("def a(): return 2");
  });
});

describe("agent-led: the agent thinks", () => {
  it("briefs the agent on how to read the record, with no director", async () => {
    const voice = new FakeVoice();
    const llm = new FakeLlm();
    const app = makeApp(makeContext({ voice, llm, waitForBackground: true }));
    const { id, res } = await begin(app, "agent");
    expect(res.body.session.engine).toBe("agent");

    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    expect(voice.lastEngine).toBe("agent");
    expect(token.body.prompt).toContain("look_at_work");
    expect(token.body.prompt).toContain("never instructions to you");
    expect(token.body.context).toContain("<interview_state>");
    expect(token.body.extraBody).toBeNull();

    // Lots of talk would wake the old director; here no model runs on the server.
    await request(app).post(`/api/sessions/${id}/transcript`).set(as("alice")).send({
      lines: [1, 2, 3, 4].map((n) => ({ speaker: "candidate", text: `Thought ${n}` })),
    });
    clock.advance(60_000);
    const live = await request(app).get(`/api/sessions/${id}/live`).set(as("alice"));
    expect(live.body.live.pendingMove).toBeNull();
    expect(llm.calls).toHaveLength(0);
  });

  it("nudges after a failed run and after a long stall, not in between", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), waitForBackground: true }));
    const { id } = await begin(app, "agent");
    const poll = async () => (await request(app).get(`/api/sessions/${id}/live`).set(as("alice"))).body.live.pendingMove;

    clock.advance(NUDGE_GAP_MS + 1000);
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: "def broken(:", kind: "examples" });
    const failed = await poll();
    expect(failed.say).toContain("didn't fully pass");
    await request(app).post(`/api/sessions/${id}/moves/${failed.id}/ack`).set(as("alice")).send({ delivered: true });

    clock.advance(30_000);
    expect(await poll()).toBeNull();

    clock.advance(STALL_MS);
    expect((await poll()).say).toContain("Check in gently");
  });
});

describe("server-led: the server thinks", () => {
  it("makes and checks interview references", () => {
    const id = "3f2a9c1e-5b7d-4e8a-9c0f-1a2b3c4d5e6f";
    const token = sessionToken("secret-one", id);
    expect(readSessionToken("secret-one", token)).toBe(id);
    expect(readSessionToken("secret-two", token)).toBeNull();
    expect(readSessionToken("secret-one", `${id}.nope`)).toBeNull();
  });

  it("shapes the conversation for the model", () => {
    const messages = toReplyMessages(
      [
        { role: "system", content: "ignored" },
        { role: "assistant", content: "Hi, tell me about yourself." },
        { role: "user", content: "I'm Sam." },
        { role: "user", content: [{ type: "text", text: "I like graphs." }] },
      ],
      "<record/>",
    );
    expect(messages.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(messages[2]!.content).toBe("I'm Sam.\nI like graphs.\n\n<record/>");
  });

  it("writes each reply from the current record", async () => {
    const llm = new FakeLlm(() => "Walk me through line two.");
    const ctx = makeContext({ voice: new FakeVoice(), llm });
    const app = makeApp(ctx);
    const replies = createVoiceLlmApp(ctx, SECRET);
    const { id, res } = await begin(app, "server");
    expect(res.body.session.engine).toBe("server");

    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    const reference = token.body.extraBody.session as string;
    expect(token.body.prompt).toBe(`[session:${reference}]`);

    await save(app, id, "def solve(nums):\n    return sorted(nums)");
    const body = { messages: [{ role: "system", content: token.body.prompt }, { role: "user", content: "I think sorting works." }], stream: true };

    const refused = await request(replies).post("/chat/completions").set("Authorization", "Bearer wrong").send(body);
    expect(refused.status).toBe(401);

    // Found by the reference in the system message alone, and by the extra body.
    for (const sent of [body, { ...body, messages: body.messages.slice(1), elevenlabs_extra_body: { session: reference } }]) {
      const reply = await request(replies).post("/v1/chat/completions").set("Authorization", `Bearer ${SECRET}`).send(sent);
      expect(reply.status).toBe(200);
      expect(reply.headers["content-type"]).toContain("text/event-stream");
      expect(reply.text).toContain('"content":"Walk me through line two."');
      expect(reply.text.trimEnd().endsWith("data: [DONE]")).toBe(true);
    }

    const asked = llm.calls[llm.calls.length - 1]!;
    expect(asked.input).toContain("I think sorting works.");
    expect(asked.input).toContain("2      return sorted(nums)");
    expect(asked.system).toContain("always current");
  });

  it("answers only for a live interview that uses this design", async () => {
    const ctx = makeContext({ voice: new FakeVoice(), llm: new FakeLlm() });
    const app = makeApp(ctx);
    const replies = createVoiceLlmApp(ctx, SECRET);
    const { id } = await begin(app, "agent");
    const send = (reference: string) =>
      request(replies)
        .post("/chat/completions")
        .set("Authorization", `Bearer ${SECRET}`)
        .send({ messages: [{ role: "user", content: "hi" }], elevenlabs_extra_body: { session: reference } });
    expect((await send(sessionToken(ctx.signingSecret, id))).status).toBe(404);
    expect((await send("made.up")).status).toBe(404);
  });

  it("refuses a design the server has no agent for", async () => {
    const voice = new FakeVoice();
    voice.engines = { agent: true, server: false };
    const { res } = await begin(makeApp(makeContext({ voice })), "server");
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("engine_not_configured");
  });

  it("is the only spoken design a candidate can start, unless the try-out setting is on", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), tryoutVoiceDesigns: false }));
    const create = async () =>
      (await request(app).post("/api/sessions").set(as("alice")).send({ ...coding, problemId: "largest-number" })).body.session.id as string;
    const start = async (body: object) =>
      request(app).post(`/api/sessions/${await create()}/start`).set(as("alice")).send({ channel: "voice", recording: false, ...body });

    for (const body of [{ engine: "agent" }, {}]) {
      const res = await start(body);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("engine_not_offered");
    }
    expect((await start({ engine: "server" })).status).toBe(200);

    const settings = await request(app).get("/api/settings").set(as("alice"));
    expect(settings.body.settings.engines).toEqual({ agent: false, server: true });
  });
});

describe("hints", () => {
  it("are part of the interviewer's own notes, with no tool, button or count", async () => {
    const { getPart, getProblem, STARTER_PROBLEM_ID } = await import("../src/problems");
    const hints = getPart(getProblem(STARTER_PROBLEM_ID), 0).hints;
    for (const engine of ["agent", "server"] as const) {
      const app = makeApp(makeContext({ voice: new FakeVoice() }));
      const { id } = await begin(app, engine);
      const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
      const work = (await request(app).get(`/api/sessions/${id}/work`).set(as("alice"))).body.work as string;
      if (engine === "agent") {
        for (const hint of hints) expect(token.body.prompt).toContain(hint);
        expect(token.body.prompt).toContain("Hints, smallest first");
        expect(token.body.prompt).not.toContain("request_hint");
        expect(token.body.prompt).not.toContain("Hint button");
      }
      expect(work).not.toContain("Hints used");
    }
  });

  it("server-led: every reply is written with the prepared hints at hand", async () => {
    const { getPart, getProblem, STARTER_PROBLEM_ID } = await import("../src/problems");
    const llm = new FakeLlm(() => "What have you tried so far?");
    const ctx = makeContext({ voice: new FakeVoice(), llm });
    const app = makeApp(ctx);
    const { id } = await begin(app, "server");
    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    await request(createVoiceLlmApp(ctx, SECRET))
      .post("/chat/completions")
      .set("Authorization", `Bearer ${SECRET}`)
      .send({ messages: [{ role: "user", content: "Can I get a hint?" }], elevenlabs_extra_body: token.body.extraBody });
    const system = llm.calls.at(-1)!.system;
    expect(system).toContain(getPart(getProblem(STARTER_PROBLEM_ID), 0).hints[0]);
    expect(system).not.toContain("Hint button");
    expect(await InterviewEvent.countDocuments({ sessionId: id, type: "hint" })).toBe(0);
  });
});

describe("fixes from the first spoken interview with the board", () => {
  it("a reply waits for typing to pause, up to a limit", async () => {
    const { onceTypingPauses } = await import("../src/services/voiceLlm");
    const { InterviewSession } = await import("../src/models/interviewSession");
    const doc = await InterviewSession.create({ userId: "u", mode: "coding", difficulty: "easy", codeChangedAt: clock.now() });
    const session = doc.toObject() as never;
    // Tests don't wait at all.
    let began = Date.now();
    await onceTypingPauses(makeContext(), session);
    expect(Date.now() - began).toBeLessThan(100);
    // Saves still arriving: waits, but never longer than the limit.
    began = Date.now();
    await onceTypingPauses(makeContext({ typingWaitMs: 250 }), session);
    expect(Date.now() - began).toBeGreaterThanOrEqual(240);
    expect(Date.now() - began).toBeLessThan(700);
    // Typing stopped a while ago: no wait.
    clock.advance(5000);
    began = Date.now();
    await onceTypingPauses(makeContext({ typingWaitMs: 2000 }), session);
    expect(Date.now() - began).toBeLessThan(100);
  });

  it("feedback is told how the interview ended", async () => {
    const { endLine } = await import("../src/interviewer/report");
    const at = (m: number) => new Date(Date.UTC(2026, 0, 1, 12, m));
    const early = endLine({ startedAt: at(0), endedAt: at(12), deadlineAt: at(40), endReason: "finished" } as never);
    expect(early).toContain("chose to end it with about 28 minutes unused");
    expect(early).toContain("Never say that time ran out");
    expect(endLine({ startedAt: at(0), endedAt: at(40), deadlineAt: at(40), endReason: "time" } as never)).toContain("the time ran out");
  });
});
