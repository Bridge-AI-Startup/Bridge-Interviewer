import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createVoiceLlmApp } from "../src/services/voiceLlm";
import { makeContext, useTestDatabase } from "./helpers";

const SECRET = "voice-llm-test-secret";

// A host that opens one port (Render) reaches the voice replies on the main app.
describe("voice replies on the main port", () => {
  useTestDatabase();

  const appWith = (voice: boolean) => {
    const ctx = makeContext();
    return createApp({
      verifyToken: async () => ({ uid: "alice", email: null }),
      isDatabaseReady: () => mongoose.connection.readyState === 1,
      webOrigin: "http://localhost:5173",
      ctx,
      voiceLlm: voice ? createVoiceLlmApp(ctx, SECRET) : undefined,
    });
  };

  it("answers under /voice-llm and checks the secret there", async () => {
    const app = appWith(true);
    const wrong = await request(app).post("/voice-llm/chat/completions").set("Authorization", "Bearer nope").send({ messages: [] });
    expect(wrong.status).toBe(401);
    const right = await request(app).post("/voice-llm/v1/chat/completions").set("Authorization", `Bearer ${SECRET}`).send({ messages: [] });
    expect(right.status).toBe(404);
    expect(right.body.error.message).toMatch(/No interview in progress/);
    expect((await request(app).get("/api/health")).status).toBe(200);
  });

  it("is absent when Server-led voice is not set up", async () => {
    const res = await request(appWith(false)).post("/voice-llm/chat/completions").set("Authorization", `Bearer ${SECRET}`).send({ messages: [] });
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toMatch(/No interview in progress/);
  });
});
