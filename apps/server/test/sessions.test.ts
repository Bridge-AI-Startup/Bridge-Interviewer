import request from "supertest";
import { describe, expect, it } from "vitest";
import { InterviewSession } from "../src/models/interviewSession";
import { as, makeApp, useTestDatabase } from "./helpers";

const app = makeApp();
const coding = { mode: "coding", difficulty: "medium", language: "python" };

useTestDatabase();

describe("health", () => {
  it("reports the database as up", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, database: "up" });
  });
});

describe("sign-in", () => {
  it("rejects missing and invalid tokens", async () => {
    expect((await request(app).get("/api/sessions")).status).toBe(401);
    const res = await request(app).get("/api/sessions").set({ Authorization: "Bearer nope" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthenticated");
  });
});

describe("the problem list", () => {
  it("lists every problem by title, without statements, tests or hints", async () => {
    const res = await request(app).get("/api/problems").set(as("alice"));
    expect(res.status).toBe(200);
    expect(res.body.problems.length).toBeGreaterThan(5);
    for (const problem of res.body.problems) {
      expect(Object.keys(problem).sort()).toEqual(["companies", "difficulty", "followUps", "id", "kind", "languages", "title", "topics"]);
    }
    expect((await request(app).get("/api/problems")).status).toBe(401);
  });
});

describe("creating sessions", () => {
  it("creates a coding session", async () => {
    const res = await request(app).post("/api/sessions").set(as("alice")).send(coding);
    expect(res.status).toBe(201);
    expect(res.body.session).toMatchObject({ mode: "coding", difficulty: "medium", language: "python", status: "created" });
    expect(await InterviewSession.countDocuments({ userId: "alice" })).toBe(1);
  });

  it.each(["behavioral", "system-design"])("refuses the planned %s mode", async (mode) => {
    const res = await request(app).post("/api/sessions").set(as("alice")).send({ mode, difficulty: "easy" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("mode_not_available");
    expect(await InterviewSession.countDocuments()).toBe(0);
  });

  it.each([
    ["no language", { mode: "coding", difficulty: "easy" }],
    ["an unsupported language", { ...coding, language: "cobol" }],
    ["an unknown mode", { ...coding, mode: "trivia" }],
    ["an extra field", { ...coding, userId: "bob" }],
  ])("rejects %s", async (_name, body) => {
    const res = await request(app).post("/api/sessions").set(as("alice")).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
  });

  it("rejects a malformed body", async () => {
    const res = await request(app)
      .post("/api/sessions")
      .set({ ...as("alice"), "Content-Type": "application/json" })
      .send("{not json");
    expect(res.status).toBe(400);
  });
});

describe("ownership", () => {
  it("only lists and returns your own sessions", async () => {
    const created = await request(app).post("/api/sessions").set(as("alice")).send(coding);
    const id = created.body.session.id;

    const mine = await request(app).get("/api/sessions").set(as("alice"));
    expect(mine.body.sessions.map((s: { id: string }) => s.id)).toEqual([id]);
    expect((await request(app).get(`/api/sessions/${id}`).set(as("alice"))).status).toBe(200);

    const theirs = await request(app).get("/api/sessions").set(as("bob"));
    expect(theirs.body.sessions).toEqual([]);
    const peek = await request(app).get(`/api/sessions/${id}`).set(as("bob"));
    expect(peek.status).toBe(404);
  });

  it("returns 404 for a malformed id", async () => {
    expect((await request(app).get("/api/sessions/not-an-id").set(as("alice"))).status).toBe(404);
  });
});
