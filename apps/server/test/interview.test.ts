import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewEvent } from "../src/models/interviewEvent";
import { InterviewSession } from "../src/models/interviewSession";
import { UserUsage } from "../src/models/usage";
import { getProblem } from "../src/problems";
import { as, clock, coding, makeApp, makeContext, useTestDatabase } from "./helpers";

const ctx = makeContext();
const app = makeApp(ctx);

useTestDatabase();

async function startInterview(uid = "alice", body: object = coding) {
  const created = await request(app).post("/api/sessions").set(as(uid)).send(body);
  const id = created.body.session.id as string;
  const started = await request(app).post(`/api/sessions/${id}/start`).set(as(uid)).send({ channel: "text", recording: false });
  return { id, res: started };
}

describe("starting an interview", () => {
  it("picks a problem of the right difficulty and starts the clock", async () => {
    const { res } = await startInterview();
    expect(res.status).toBe(200);
    const s = res.body.session;
    expect(s.status).toBe("in-progress");
    expect(s.phase).toBe("intro");
    expect(s.problem.difficulty).toBe("easy");
    expect(s.problem.starterCode.python).toContain("def ");
    expect(new Date(s.deadlineAt).getTime() - new Date(s.startedAt).getTime()).toBe(40 * 60_000);
    const secret = getProblem(s.problem.id);
    expect(JSON.stringify(s)).not.toContain(secret.hints[0]);
    expect(JSON.stringify(s)).not.toContain(secret.expectedApproach);
  });

  it("is idempotent", async () => {
    const { id } = await startInterview();
    const again = await request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "text", recording: false });
    expect(again.status).toBe(200);
    expect((await UserUsage.findOne({ userId: "alice" }))!.used).toBe(1);
  });

  it("does not repeat a problem until the pool runs out", async () => {
    const ctx2 = makeContext({ limits: { ...ctx.limits, interviewsPerUser: 10 } });
    const app2 = makeApp(ctx2);
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const created = await request(app2).post("/api/sessions").set(as("carol")).send(coding);
      const res = await request(app2).post(`/api/sessions/${created.body.session.id}/start`).set(as("carol")).send({ channel: "text", recording: false });
      seen.add(res.body.session.problem.id);
    }
    expect(seen.size).toBe(3);
  });

  it("stops at the per-person cap, counting parallel starts correctly", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      ids.push((await request(app).post("/api/sessions").set(as("alice")).send(coding)).body.session.id);
    }
    const results = await Promise.all(
      ids.map((id) => request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "text", recording: false })),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 429, 429]);
    expect(results.find((r) => r.status === 429)!.body.error.code).toBe("interview_limit_reached");
    expect((await UserUsage.findOne({ userId: "alice" }))!.used).toBe(3);
  });

  it("stops at the site-wide daily limit and returns the person's use", async () => {
    const small = makeApp(makeContext({ limits: { ...ctx.limits, dailyInterviewLimit: 1 } }));
    const a = (await request(small).post("/api/sessions").set(as("alice")).send(coding)).body.session.id;
    const b = (await request(small).post("/api/sessions").set(as("bob")).send(coding)).body.session.id;
    expect((await request(small).post(`/api/sessions/${a}/start`).set(as("alice")).send({ channel: "text", recording: false })).status).toBe(200);
    const res = await request(small).post(`/api/sessions/${b}/start`).set(as("bob")).send({ channel: "text", recording: false });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("daily_limit_reached");
    expect((await UserUsage.findOne({ userId: "bob" }))?.used ?? 0).toBe(0);
  });

  it("lets team members past the per-person cap", async () => {
    const team = makeApp(makeContext({ limits: { ...ctx.limits, interviewsPerUser: 1, unlimitedUserIds: ["dev"] } }));
    for (let i = 0; i < 2; i++) {
      const id = (await request(team).post("/api/sessions").set(as("dev")).send(coding)).body.session.id;
      expect((await request(team).post(`/api/sessions/${id}/start`).set(as("dev")).send({ channel: "text", recording: false })).status).toBe(200);
    }
  });
});

describe("running code", () => {
  async function started(language: "python" | "javascript") {
    const { id, res } = await startInterview("alice", { ...coding, language });
    return { id, problem: getProblem(res.body.session.problem.id) };
  }

  it.each(["python", "javascript"] as const)("passes a right %s solution and shows example details", async (language) => {
    const { id, problem } = await started(language);
    clock.advance(5000);
    const res = await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference[language], kind: "examples" });
    expect(res.status).toBe(200);
    expect(res.body.run.passed).toBe(res.body.run.total);
    expect(res.body.run.cases[0].input).toBeTruthy();
    expect(res.body.run.cases[0].expected).toBe(res.body.run.cases[0].actual);

    clock.advance(5000);
    const hidden = await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference[language], kind: "hidden" });
    expect(hidden.body.run.passed).toBe(problem.tests.length);
    for (const c of hidden.body.run.cases) {
      expect(c.input).toBeUndefined();
      expect(c.expected).toBeUndefined();
      expect(c.output).toBeUndefined();
    }
  });

  it.each(["python", "javascript"] as const)("fails a wrong %s solution", async (language) => {
    const { id, problem } = await started(language);
    const params = problem.params.join(", ");
    const name = problem.functionName[language];
    const wrong = language === "python" ? `def ${name}(${params}):\n    return 12345\n` : `function ${name}(${params}) { return 12345; }`;
    const res = await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: wrong, kind: "examples" });
    expect(res.body.run.passed).toBe(0);
    expect(res.body.run.cases[0]).toMatchObject({ status: "failed", actual: "12345" });
  });

  it("logs code snapshots and test runs as evidence", async () => {
    const { id, problem } = await started("python");
    clock.advance(30_000);
    await request(app).post(`/api/sessions/${id}/code`).set(as("alice")).send({ code: "def x(): pass" });
    await request(app).post(`/api/sessions/${id}/code`).set(as("alice")).send({ code: "def x(): pass" });
    clock.advance(30_000);
    await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    const events = (await request(app).get(`/api/sessions/${id}/events`).set(as("alice"))).body.events;
    expect(events.map((e: { type: string }) => e.type)).toEqual(["phase-change", "transcript", "code-snapshot", "code-snapshot", "test-run"]);
    expect(events[2].t).toBe(30_000);
    expect(events[4].data.summary).toMatch(/passed/);
  });

  it("runs one at a time but allows back-to-back runs", async () => {
    const { id, problem } = await started("python");
    const send = () => request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: problem.reference.python, kind: "examples" });
    const [a, b] = await Promise.all([send(), send()]);
    expect([a.status, b.status].sort()).toEqual([200, 429]);
    expect((await send()).status).toBe(200);
  });

  it("won't run someone else's interview", async () => {
    const { id } = await started("python");
    const res = await request(app).post(`/api/sessions/${id}/runs`).set(as("bob")).send({ code: "x", kind: "examples" });
    expect(res.status).toBe(404);
    expect((await request(app).get(`/api/sessions/${id}/events`).set(as("bob"))).status).toBe(404);
    expect((await request(app).post(`/api/sessions/${id}/end`).set(as("bob")).send({})).status).toBe(404);
  });

  it("refuses code after the time limit and ends the interview", async () => {
    const { id } = await started("python");
    clock.advance(41 * 60_000);
    const res = await request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send({ code: "x", kind: "examples" });
    expect(res.status).toBe(409);
    const session = await InterviewSession.findById(id);
    expect(session!.status).toBe("completed");
    expect(session!.endReason).toBe("time");
  });
});

describe("ending an interview", () => {
  it("runs the final tests on the latest code", async () => {
    const { id, res } = await startInterview();
    const problem = getProblem(res.body.session.problem.id);
    clock.advance(10 * 60_000);
    await request(app).post(`/api/sessions/${id}/code`).set(as("alice")).send({ code: problem.reference.python });
    const ended = await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    expect(ended.body.session.status).toBe("completed");
    expect(ended.body.session.latestRun.kind).toBe("final");
    expect(ended.body.session.latestRun.passed).toBe(problem.examples.length + problem.tests.length);
    expect((await UserUsage.findOne({ userId: "alice" }))!.used).toBe(1);
  });

  it("gives the interview back when it ends within two minutes", async () => {
    const { id } = await startInterview();
    clock.advance(60_000);
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({ reason: "technical" });
    expect((await UserUsage.findOne({ userId: "alice" }))!.used).toBe(0);
    expect((await InterviewSession.findById(id))!.quota!.refunded).toBe(true);
  });

  it("doesn't refund when the person had already been talking", async () => {
    const { id } = await startInterview();
    const session = (await InterviewSession.findById(id))!;
    for (let i = 0; i < 3; i++) {
      await InterviewEvent.create({ sessionId: session._id, userId: "alice", t: i, type: "transcript", data: { speaker: "candidate", text: "hi" } });
    }
    clock.advance(60_000);
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    expect((await UserUsage.findOne({ userId: "alice" }))!.used).toBe(1);
  });
});
