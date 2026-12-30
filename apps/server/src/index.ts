import { createApp } from "./app";
import { createSupabaseVerifier } from "./auth/supabase";
import { StripeBilling } from "./billing/stripe";
import { codeRunnerKind, loadConfig } from "./config";
import type { ServerContext } from "./context";
import { closeDatabase, connectDatabase, isDatabaseReady } from "./db/pool";
import { createLlm } from "./llm";
import { loadProblems } from "./problems/stored";
import { E2BRunner } from "./runner/e2b";
import { LocalRunner } from "./runner/local";
import { sweepExpired } from "./services/live";
import { finishRecording, sweepOldRecordings } from "./services/recording";
import { generateReport, sweepStuckReports } from "./services/report";
import { LocalStorage } from "./storage/local";
import { S3Storage } from "./storage/s3";
import { randomBytes } from "node:crypto";
import { createVoiceLlmApp } from "./services/voiceLlm";
import { ElevenLabsVoice } from "./voice/elevenlabs";

const config = loadConfig();

await connectDatabase(config.DATABASE_URL, config.DATABASE_CA_CERT);
const storedProblems = await loadProblems();

const runnerKind = codeRunnerKind(config);
if (runnerKind === "local") {
  console.warn("[server] CODE_RUNNER=local: code runs on this machine without isolation. Development only.");
}

const ctx: ServerContext = {
  limits: { interviewMinutes: config.INTERVIEW_MINUTES, interviewsPerDay: config.INTERVIEWS_PER_DAY, freeSpokenInterviews: config.FREE_SPOKEN_INTERVIEWS },
  runner:
    runnerKind === "e2b"
      ? new E2BRunner(config.E2B_API_KEY!, (config.INTERVIEW_MINUTES + 10) * 60_000)
      : new LocalRunner(),
  llm: createLlm(config),
  voice:
    config.ELEVENLABS_API_KEY && config.ELEVENLABS_AGENT_ID
      ? new ElevenLabsVoice(
          config.ELEVENLABS_API_KEY,
          config.ELEVENLABS_AGENT_ID,
          // Needs the secret too: without it the reply route stays closed.
          config.VOICE_LLM_SECRET ? (config.ELEVENLABS_SERVER_AGENT_ID ?? null) : null,
        )
      : null,
  billing:
    config.STRIPE_SECRET_KEY && config.STRIPE_WEBHOOK_SECRET && config.STRIPE_PRICE_ID
      ? new StripeBilling(config.STRIPE_SECRET_KEY, config.STRIPE_WEBHOOK_SECRET, config.STRIPE_PRICE_ID, config.WEB_ORIGIN)
      : null,
  tryoutVoiceDesigns: config.VOICE_TRYOUT_DESIGNS,
  recordingEnabled: config.RECORDING_ENABLED,
  storage: config.S3_BUCKET ? new S3Storage(config.S3_BUCKET, config.S3_REGION) : new LocalStorage(config.STORAGE_DIR),
  // Development falls back to a random secret: media links stop working after a restart.
  signingSecret: config.SIGNING_SECRET ?? randomBytes(32).toString("hex"),
  retentionDays: config.RECORDING_RETENTION_DAYS,
  now: () => new Date(),
};
ctx.afterEnd = async (session) => {
  await finishRecording(ctx, session);
  await generateReport(ctx, session._id.toString());
};
if (!ctx.llm) console.warn("[server] No LLM key: the interviewer uses scripted replies and reports are off.");
if (!ctx.voice) console.warn("[server] ElevenLabs not configured: interviews run in text mode.");
if (!ctx.billing) console.warn("[server] Stripe not configured: nobody can subscribe.");

// ElevenLabs calls this for each reply in the "server" voice design. It is served
// twice: on its own port, so that in development a tunnel exposes only this one
// route, and under /voice-llm on the main port, for hosts that open only one.
const voiceLlmApp = config.VOICE_LLM_SECRET ? createVoiceLlmApp(ctx, config.VOICE_LLM_SECRET) : null;

const app = createApp({
  verifyToken: createSupabaseVerifier(config),
  isDatabaseReady,
  webOrigin: config.WEB_ORIGIN,
  ctx,
  voiceLlm: voiceLlmApp ?? undefined,
});

const server = app.listen(config.PORT, () => {
  console.log(`[server] listening on :${config.PORT} (${config.NODE_ENV}, sign-in ${config.SUPABASE_URL ? "Supabase" : "off: SUPABASE_URL is not set"}, runner ${runnerKind}, llm ${ctx.llm?.provider ?? "none"}, voice ${ctx.voice ? "on" : "off"}, ${storedProblems} problems from the database)`);
});

const voiceLlm = voiceLlmApp
  ? voiceLlmApp.listen(config.VOICE_LLM_PORT, () => {
      console.log(`[server] voice replies on :${config.VOICE_LLM_PORT} and :${config.PORT}/voice-llm (design "server" ${ctx.voice?.engines.server ? "ready" : "needs ELEVENLABS_SERVER_AGENT_ID"})`);
    })
  : null;

// The time limit holds even if the browser closes: end overdue interviews.
// Also deletes recordings past the retention period and unsticks reports.
let sweeps = 0;
const sweeper = setInterval(() => {
  sweepExpired(ctx).catch((error) => console.error("[sweeper] failed:", error));
  if (sweeps++ % 20 === 0) {
    sweepOldRecordings(ctx).catch((error) => console.error("[sweeper] recordings failed:", error));
    sweepStuckReports(ctx).catch((error) => console.error("[sweeper] reports failed:", error));
  }
}, 30_000);

async function shutdown(signal: string) {
  console.log(`[server] ${signal} received, shutting down`);
  clearInterval(sweeper);
  server.close();
  voiceLlm?.close();
  await closeDatabase();
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
