import request from "supertest";
import { describe, expect, it } from "vitest";
import { as, makeApp, useTestDatabase } from "./helpers";

const app = makeApp();
const answers = { name: "Alice", goal: "internship", timeline: "month", language: "python" };

useTestDatabase();

describe("account setup", () => {
  it("has no profile until setup is finished, then keeps the answers", async () => {
    expect((await request(app).get("/api/profile")).status).toBe(401);
    expect((await request(app).get("/api/profile").set(as("alice"))).body).toEqual({ profile: null });

    const saved = await request(app).put("/api/profile").set(as("alice")).send(answers);
    expect(saved.status).toBe(200);
    expect(saved.body.profile).toEqual({ ...answers, email: "alice@example.com" });
    expect((await request(app).get("/api/profile").set(as("alice"))).body.profile).toEqual({ ...answers, email: "alice@example.com" });
  });

  it("keeps each person's profile apart and lets them change it", async () => {
    await request(app).put("/api/profile").set(as("alice")).send(answers);
    expect((await request(app).get("/api/profile").set(as("bob"))).body.profile).toBeNull();

    await request(app).put("/api/profile").set(as("alice")).send({ ...answers, language: "javascript" });
    expect((await request(app).get("/api/profile").set(as("alice"))).body.profile.language).toBe("javascript");
  });

  it("refuses answers that aren't on the form", async () => {
    for (const bad of [{ ...answers, name: " " }, { ...answers, goal: "world domination" }, { ...answers, extra: 1 }, {}]) {
      const res = await request(app).put("/api/profile").set(as("alice")).send(bad);
      expect(res.status).toBe(400);
    }
    expect((await request(app).get("/api/profile").set(as("alice"))).body.profile).toBeNull();
  });
});
