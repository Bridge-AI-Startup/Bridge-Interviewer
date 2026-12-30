import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createApp } from "../src/app";
import type { TokenVerifier } from "../src/auth/supabase";
import type { ServerContext } from "../src/context";
import { closeDatabase, connectDatabase, isDatabaseReady, query } from "../src/db/pool";
import type { Llm } from "../src/llm";
import { LocalRunner } from "../src/runner/local";
import { finishRecording } from "../src/services/recording";
import { generateReport } from "../src/services/report";
import { LocalStorage } from "../src/storage/local";
import type { VoiceProvider } from "../src/voice/elevenlabs";

// Each run makes its own throwaway database on the local Postgres and drops it afterwards.
const ADMIN_DB = process.env.DATABASE_URL_TEST ?? "postgresql://127.0.0.1:5432/postgres";
const TEST_DB_NAME = `interviewer_test_${process.pid}`;
const MIGRATIONS = path.resolve(import.meta.dirname, "../../../supabase/migrations");

async function admin(sql: string) {
  const client = new pg.Client({ connectionString: ADMIN_DB });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

export const fakeVerifier: TokenVerifier = async (token) => {
  const uid = /^token-(\w+)$/.exec(token)?.[1];
  if (!uid) throw new Error("bad token");
  return { uid, email: `${uid}@example.com` };
};

export const as = (uid: string) => ({ Authorization: `Bearer token-${uid}` });
export const coding = { mode: "coding", difficulty: "easy", language: "python" };

/** A clock tests can move. */
export const clock = {
  time: new Date("2026-12-16T12:00:00Z").getTime(),
  now: () => new Date(clock.time),
  advance(ms: number) {
    clock.time += ms;
  },
};

export const TEST_STORAGE = `${process.env.TMPDIR ?? "/tmp"}/interviewer-test-storage-${process.pid}`;

export function makeContext(overrides: Partial<ServerContext> = {}): ServerContext {
  const ctx: ServerContext = {
    limits: { interviewMinutes: 40, interviewsPerDay: 1000, freeSpokenInterviews: 1000 },
    runner: new LocalRunner(),
    llm: null,
    voice: null,
    billing: null,
    // Most tests cover all three voice designs. The server itself leaves this off.
    tryoutVoiceDesigns: true,
    recordingEnabled: false,
    storage: new LocalStorage(TEST_STORAGE),
    signingSecret: "test-secret-test-secret-test-secret",
    retentionDays: 30,
    now: clock.now,
    typingWaitMs: 0,
    ...overrides,
  };
  ctx.afterEnd ??= async (session) => {
    await finishRecording(ctx, session);
    await generateReport(ctx, session._id.toString());
  };
  return ctx;
}

export function makeApp(ctx: ServerContext = makeContext()) {
  return createApp({
    verifyToken: fakeVerifier,
    isDatabaseReady,
    webOrigin: "http://localhost:5173",
    ctx,
  });
}

/** Connects to a throwaway database and empties it before each test. */
export function useTestDatabase() {
  beforeAll(async () => {
    await admin(`drop database if exists ${TEST_DB_NAME}`);
    await admin(`create database ${TEST_DB_NAME}`);
    const url = new URL(ADMIN_DB);
    url.pathname = `/${TEST_DB_NAME}`;
    await connectDatabase(url.toString());
    for (const file of readdirSync(MIGRATIONS).sort()) await query(readFileSync(path.join(MIGRATIONS, file), "utf8"));
  });
  beforeEach(async () => {
    clock.time = new Date("2026-12-16T12:00:00Z").getTime();
    await query("truncate interviews, interview_events, usage, profiles, billing");
  });
  afterAll(async () => {
    await closeDatabase();
    await admin(`drop database if exists ${TEST_DB_NAME}`);
  });
}

/** Records what the app asked and answers with the given functions. */
export class FakeLlm implements Llm {
  readonly provider = "fake";
  calls: { kind: "chat" | "json"; role: string; system: string; input: string; name?: string }[] = [];

  constructor(
    private readonly onChat: (input: string) => string = () => "Tell me more.",
    private readonly onJson: (name: string, prompt: string) => unknown = () => ({}),
  ) {}

  model() {
    return "fake-model";
  }

  async chat(input: Parameters<Llm["chat"]>[0]) {
    const text = input.messages.map((m) => `${m.role}: ${m.content}`).join("\n");
    this.calls.push({ kind: "chat", role: input.role, system: input.system, input: text });
    return this.onChat(text);
  }

  async json<T>(input: Parameters<Llm["json"]>[0]): Promise<T> {
    this.calls.push({ kind: "json", role: input.role, system: input.system, input: input.prompt, name: input.name });
    return input.schema.parse(this.onJson(input.name, input.prompt)) as T;
  }
}

export class FakeVoice implements VoiceProvider {
  minted = 0;
  engines = { agent: true, server: true };
  lastEngine: string | null = null;
  async mintToken(engine: "agent" | "server" | null = null) {
    this.lastEngine = engine;
    this.minted++;
    return `voice-token-${this.minted}`;
  }
}
