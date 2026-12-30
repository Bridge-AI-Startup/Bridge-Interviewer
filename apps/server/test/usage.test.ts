import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewSession } from "../src/models/interviewSession";
import { MAX_REPLIES_PER_INTERVIEW } from "../src/services/usage";
import { createVoiceLlmApp } from "../src/services/voiceLlm";
import { as, clock, coding, FakeLlm, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

type App = ReturnType<typeof makeApp>;
const limited = () => makeApp(makeContext({ limits: { interviewMinutes: 40, interviewsPerDay: 3, freeSpokenInterviews: 1000 } }));
const create = (app: App, uid = "alice") => request(app).post("/api/sessions").set(as(uid)).send(coding);
const start = (app: App, id: string, uid = "alice", body: object = { channel: "text", recording: false }) =>
  request(app).post(`/api/sessions/${id}/start`).set(as(uid)).send(body);
const createMany = async (app: App, n: number) => {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push((await create(app)).body.session.id);
  return ids;
};

describe("interviews per day", () => {
  it("refuses the fourth start, says when to come back, and allows it the next day", async () => {
    const app = limited();
    const ids = await createMany(app, 4);
    for (const id of ids.slice(0, 3)) expect((await start(app, id)).status).toBe(200);
    const refused = await start(app, ids[3]!);
    expect(refused.status).toBe(429);
    // The test clock starts at noon UTC.
    expect(refused.body.error).toEqual({
      code: "interview_limit_reached",
      message: "You've used your 3 interviews for today. You can start another in about 12 hours.",
    });
    // Nothing can be set up either, but someone else isn't affected.
    expect((await create(app)).status).toBe(429);
    expect((await create(app, "bob")).status).toBe(201);

    clock.advance(12 * 60 * 60_000);
    expect((await start(app, ids[3]!)).status).toBe(200);
  });

  it("holds when many start at once", async () => {
    const app = limited();
    const ids = await createMany(app, 5);
    const statuses = (await Promise.all(ids.map((id) => start(app, id)))).map((r) => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 429, 429]);
  });

  it("counts an interview once, however many times it is started", async () => {
    const app = limited();
    const ids = await createMany(app, 3);
    await Promise.all([start(app, ids[0]!), start(app, ids[0]!), start(app, ids[0]!)]);
    await start(app, ids[0]!);
    expect((await start(app, ids[1]!)).status).toBe(200);
    expect((await start(app, ids[2]!)).status).toBe(200);
  });

  it("doesn't count a start that was refused", async () => {
    const app = limited();
    const ids = await createMany(app, 3);
    for (let i = 0; i < 4; i++) expect((await start(app, ids[0]!, "alice", { channel: "voice", recording: false })).status).toBe(422);
    for (const id of ids) expect((await start(app, id)).status).toBe(200);
  });

  it("doesn't give an interview back when it is deleted", async () => {
    const app = limited();
    for (const id of await createMany(app, 3)) {
      await start(app, id);
      await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
      expect((await request(app).delete(`/api/sessions/${id}`).set(as("alice"))).status).toBe(200);
    }
    expect((await create(app)).status).toBe(429);
  });
});

describe("replies per interview", () => {
  const useUp = (id: string, left: number) => InterviewSession.updateOne({ _id: id }, { $set: { replyCount: MAX_REPLIES_PER_INTERVIEW - left } });

  it("stops messages and hints in text chat without calling the model", async () => {
    const llm = new FakeLlm();
    const app = makeApp(makeContext({ llm }));
    const [id] = await createMany(app, 1);
    await start(app, id!);
    await useUp(id!, 1);
    const say = () => request(app).post(`/api/sessions/${id}/messages`).set(as("alice")).send({ text: "Hello" });
    expect((await say()).status).toBe(200);
    const calls = llm.calls.length;
    const refused = await say();
    expect(refused.status).toBe(429);
    expect(refused.body.error.message).toMatch(/End it to get your feedback/);
    expect((await request(app).post(`/api/sessions/${id}/hints`).set(as("alice")).send({})).status).toBe(429);
    expect(llm.calls).toHaveLength(calls);
    // A refused message isn't saved, and a refused hint isn't used up.
    const { lines } = (await request(app).get(`/api/sessions/${id}/transcript`).set(as("alice"))).body;
    expect(lines).toHaveLength(3);
    expect((await InterviewSession.findById(id))!.hintsUsed).toBe(0);
  });

  it("asks the candidate to finish in a Server-led call, without calling the model", async () => {
    const llm = new FakeLlm(() => "What's your plan?");
    const ctx = makeContext({ llm, voice: new FakeVoice() });
    const app = makeApp(ctx);
    const [id] = await createMany(app, 1);
    await start(app, id!, "alice", { channel: "voice", recording: false, engine: "server" });
    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    const ask = () =>
      request(createVoiceLlmApp(ctx, "secret"))
        .post("/chat/completions")
        .set("Authorization", "Bearer secret")
        .send({ messages: [{ role: "user", content: "Hi" }], elevenlabs_extra_body: token.body.extraBody });
    await useUp(id!, 1);
    expect((await ask()).text).toContain("What's your plan?");
    const calls = llm.calls.length;
    expect((await ask()).text).toContain("Press End interview");
    expect(llm.calls).toHaveLength(calls);
  });
});
