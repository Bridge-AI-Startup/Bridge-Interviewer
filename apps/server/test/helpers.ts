import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createApp } from "../src/app";
import type { TokenVerifier } from "../src/auth/firebase";
import type { ServerContext } from "../src/context";
import { InterviewEvent } from "../src/models/interviewEvent";
import { InterviewSession } from "../src/models/interviewSession";
import { DailyUsage, UserUsage } from "../src/models/usage";
import { LocalRunner } from "../src/runner/local";

const TEST_DB = process.env.MONGODB_URI_TEST ?? `mongodb://127.0.0.1:27017/interviewer_test_${process.pid}`;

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

export function makeContext(overrides: Partial<ServerContext> = {}): ServerContext {
  return {
    limits: { interviewsPerUser: 3, interviewMinutes: 40, dailyInterviewLimit: 100, unlimitedUserIds: [] },
    runner: new LocalRunner(),
    now: clock.now,
    ...overrides,
  };
}

export function makeApp(ctx: ServerContext = makeContext()) {
  return createApp({
    verifyToken: fakeVerifier,
    isDatabaseReady: () => mongoose.connection.readyState === 1,
    webOrigin: "http://localhost:5173",
    ctx,
  });
}

/** Connects to a throwaway database and empties it before each test. */
export function useTestDatabase() {
  beforeAll(async () => {
    await mongoose.connect(TEST_DB, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([InterviewSession.syncIndexes(), UserUsage.syncIndexes(), DailyUsage.syncIndexes(), InterviewEvent.syncIndexes()]);
  });
  beforeEach(async () => {
    clock.time = new Date("2026-12-16T12:00:00Z").getTime();
    await Promise.all([
      InterviewSession.deleteMany({}),
      InterviewEvent.deleteMany({}),
      UserUsage.deleteMany({}),
      DailyUsage.deleteMany({}),
    ]);
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}
