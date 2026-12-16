import mongoose from "mongoose";
import { createApp } from "./app";
import { createFirebaseVerifier } from "./auth/firebase";
import { codeRunnerKind, loadConfig } from "./config";
import type { ServerContext } from "./context";
import { createLlm } from "./llm";
import { E2BRunner } from "./runner/e2b";
import { LocalRunner } from "./runner/local";
import { sweepExpired } from "./services/live";
import { ElevenLabsVoice } from "./voice/elevenlabs";

const config = loadConfig();

await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

const runnerKind = codeRunnerKind(config);
if (runnerKind === "local") {
  console.warn("[server] CODE_RUNNER=local: code runs on this machine without isolation. Development only.");
}

const ctx: ServerContext = {
  limits: {
    interviewsPerUser: config.INTERVIEWS_PER_USER,
    interviewMinutes: config.INTERVIEW_MINUTES,
    dailyInterviewLimit: config.DAILY_INTERVIEW_LIMIT,
    unlimitedUserIds: (config.UNLIMITED_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  },
  runner:
    runnerKind === "e2b"
      ? new E2BRunner(config.E2B_API_KEY!, (config.INTERVIEW_MINUTES + 10) * 60_000)
      : new LocalRunner(),
  llm: createLlm(config),
  voice:
    config.ELEVENLABS_API_KEY && config.ELEVENLABS_AGENT_ID
      ? new ElevenLabsVoice(config.ELEVENLABS_API_KEY, config.ELEVENLABS_AGENT_ID)
      : null,
  now: () => new Date(),
};
if (!ctx.llm) console.warn("[server] No LLM key: the interviewer uses scripted replies and reports are off.");
if (!ctx.voice) console.warn("[server] ElevenLabs not configured: interviews run in text mode.");

const app = createApp({
  verifyToken: createFirebaseVerifier(config),
  isDatabaseReady: () => mongoose.connection.readyState === 1,
  webOrigin: config.WEB_ORIGIN,
  ctx,
});

const server = app.listen(config.PORT, () => {
  const signIn = config.FIREBASE_AUTH_EMULATOR_HOST ? "sign-in emulator" : "Firebase";
  console.log(`[server] listening on :${config.PORT} (${config.NODE_ENV}, ${signIn}, runner ${runnerKind}, llm ${ctx.llm?.provider ?? "none"}, voice ${ctx.voice ? "on" : "off"})`);
});

// The time limit holds even if the browser closes: end overdue interviews.
const sweeper = setInterval(() => {
  sweepExpired(ctx).catch((error) => console.error("[sweeper] failed:", error));
}, 30_000);

async function shutdown(signal: string) {
  console.log(`[server] ${signal} received, shutting down`);
  clearInterval(sweeper);
  server.close();
  await mongoose.disconnect();
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
