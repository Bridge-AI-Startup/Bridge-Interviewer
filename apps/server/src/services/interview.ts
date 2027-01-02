import { getMode, MAX_CUSTOM_INPUT, StartSessionRequest, type RunKind, type SessionDto, type TestRunResult } from "@interviewer/shared";
import { z } from "zod";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { chooseProblem, getProblem, readCustomInput, type TestCase } from "../problems";
import { appendEvent } from "./events";
import { greetInText } from "./conversation";
import { currentPart, notePartRun } from "./parts";
import { answerCustom, describeRun, runTests } from "./runs";
import { loadOwned, toDto } from "./sessions";
import { releaseSpoken, reserveSpoken } from "./plan";
import { releaseInterview, reserveInterview } from "./usage";

export const MAX_CODE_CHARS = 50_000;
/** A run holds the lock at most this long, in case the server dies mid-run. */
export const RUN_LOCK_MS = 60_000;
export const MAX_RUNS_PER_INTERVIEW = 200;
/**
 * The browser saves code within a second of each pause in typing, so the
 * record is current. The evidence log keeps a copy at most this often.
 */
export const SNAPSHOT_GAP_MS = 5000;

const CodeBody = z.strictObject({ code: z.string().max(MAX_CODE_CHARS) });
const RunBody = z.discriminatedUnion("kind", [
  z.strictObject({ code: z.string().max(MAX_CODE_CHARS), kind: z.enum(["examples", "hidden"]) }),
  z.strictObject({ code: z.string().max(MAX_CODE_CHARS), kind: z.literal("custom"), input: z.array(z.string().max(MAX_CUSTOM_INPUT)).max(10) }),
]);
const EndBody = z.strictObject({ reason: z.enum(["finished", "abandoned", "technical"]).default("finished") });

export type EndHook = (session: InterviewSessionDoc) => void;

function requireInProgress(session: InterviewSessionDoc): void {
  if (session.status !== "in-progress") {
    throw new HttpError(409, "not_in_progress", "This interview isn't in progress.");
  }
}

/** Starts the interview: reserves a use, picks a problem and starts the clock. */
export async function startInterview(ctx: ServerContext, userId: string, id: string, body: unknown): Promise<SessionDto> {
  const request = StartSessionRequest.parse(body);
  const session = await loadOwned(userId, id);
  if (session.status === "in-progress") return toDto(session);
  if (session.status !== "created") throw new HttpError(409, "already_finished", "This interview has already ended.");
  if (request.channel === "voice" && !ctx.voice) {
    throw new HttpError(422, "voice_not_configured", "Voice isn't set up on this server. Choose text instead.");
  }

  const engine = request.channel === "voice" ? (request.engine ?? null) : null;
  // Candidates only get Server-led. The other designs stay in the code for our own tests.
  if (request.channel === "voice" && engine !== "server" && !ctx.tryoutVoiceDesigns) {
    throw new HttpError(422, "engine_not_offered", "Spoken interviews use the Server-led design on this server.");
  }
  if (engine && !ctx.voice?.engines[engine]) {
    throw new HttpError(422, "engine_not_configured", "That voice design isn't set up on this server.");
  }

  const now = ctx.now();
  const seen = await InterviewSession.distinct("problemId", { userId, problemId: { $ne: null } });
  const problem = session.wantedProblemId
    ? getProblem(session.wantedProblemId)
    : chooseProblem(session.difficulty, seen as string[], Math.random, session.language);
  const firstPhase = getMode(session.mode).phases[0]!.id;
  await reserveInterview(ctx.limits, userId, now);
  const spoken = request.channel === "voice";
  /** Gives back what this start used, when it turns out not to start anything. */
  const release = async () => {
    await releaseInterview(userId, now);
    if (spoken) await releaseSpoken(userId);
  };
  if (spoken) {
    await reserveSpoken(ctx, userId, now).catch(async (error: unknown) => {
      await releaseInterview(userId, now);
      throw error;
    });
  }
  const started = await InterviewSession.findOneAndUpdate(
    { _id: session._id, userId, status: "created" },
    {
      $set: {
        status: "in-progress",
        problemId: problem.id,
        channel: request.channel,
        engine,
        phase: firstPhase,
        partIndex: 0,
        parts: [{ startedAt: now, passedAt: null, announced: false, hintsUsed: 0, run: null }],
        startedAt: now,
        deadlineAt: new Date(now.getTime() + ctx.limits.interviewMinutes * 60_000),
        "director.lastActivityAt": now,
        "director.phaseStartedAt": now,
        "recording.consent": request.recording && ctx.recordingEnabled,
      },
    },
    { returnDocument: "after", lean: true },
  ).catch(async (error: unknown) => {
    await release();
    throw error;
  });
  if (!started) {
    // Started by another request at the same moment.
    await release();
    return toDto(await loadOwned(userId, id));
  }
  const doc = started as unknown as InterviewSessionDoc;
  await appendEvent(doc, "phase-change", { from: null, to: firstPhase, by: "server" }, now, 0);
  if (request.channel === "text") await greetInText(ctx, doc);
  return toDto(doc);
}

/** Ends the interview if its time is up. Returns true when it did. */
export async function endIfExpired(ctx: ServerContext, session: InterviewSessionDoc, onEnd?: EndHook): Promise<boolean> {
  if (session.status !== "in-progress" || !session.deadlineAt) return false;
  if (ctx.now().getTime() < session.deadlineAt.getTime()) return false;
  await endInterview(ctx, session, "time", onEnd);
  return true;
}

export async function saveCode(ctx: ServerContext, userId: string, id: string, body: unknown, onEnd?: EndHook) {
  const { code } = CodeBody.parse(body);
  const session = await loadOwned(userId, id);
  requireInProgress(session);
  if (await endIfExpired(ctx, session, onEnd)) throw new HttpError(409, "not_in_progress", "Time is up for this interview.");
  if (code === session.latestCode) return { saved: false };
  const now = ctx.now();
  const log = !session.snapshotAt || now.getTime() - session.snapshotAt.getTime() >= SNAPSHOT_GAP_MS;
  await InterviewSession.updateOne(
    { _id: session._id, userId },
    { $set: { latestCode: code, codeChangedAt: now, "director.lastActivityAt": now, ...(log ? { snapshotAt: now, snapshotDue: false } : { snapshotDue: true }) } },
  );
  if (log) await appendEvent(session, "code-snapshot", snapshotData(code), now);
  return { saved: true };
}

const snapshotData = (code: string) => ({ code, lines: code.split("\n").length, chars: code.length });

/** Writes the latest code to the evidence log if a save skipped it. */
export async function logPendingSnapshot(ctx: ServerContext, session: InterviewSessionDoc, force = false): Promise<void> {
  if (!session.snapshotDue || session.latestCode == null) return;
  const now = ctx.now();
  if (!force && session.snapshotAt && now.getTime() - session.snapshotAt.getTime() < SNAPSHOT_GAP_MS) return;
  const claimed = await InterviewSession.findOneAndUpdate(
    { _id: session._id, snapshotDue: true },
    { $set: { snapshotDue: false, snapshotAt: now } },
    { returnDocument: "after", lean: true },
  );
  const code = (claimed as unknown as InterviewSessionDoc | null)?.latestCode;
  if (code != null) await appendEvent(session, "code-snapshot", snapshotData(code), now);
}

export async function runCode(
  ctx: ServerContext,
  userId: string,
  id: string,
  body: unknown,
  onEnd?: EndHook,
): Promise<TestRunResult> {
  const request = RunBody.parse(body);
  const { code, kind } = request;
  const session = await loadOwned(userId, id);
  requireInProgress(session);
  if (await endIfExpired(ctx, session, onEnd)) throw new HttpError(409, "not_in_progress", "Time is up for this interview.");

  // Checked before anything is counted: a typo in a custom test doesn't use up a run.
  let customArgs: unknown[] | undefined;
  if (request.kind === "custom") {
    if (request.input.join("").length > MAX_CUSTOM_INPUT) throw new HttpError(400, "invalid_input", `Keep a custom test under ${MAX_CUSTOM_INPUT} characters.`);
    const read = readCustomInput(currentPart(session).def, request.input);
    if ("wrong" in read) throw new HttpError(400, "invalid_input", read.wrong);
    customArgs = read.args;
  }

  const now = ctx.now();
  // Claim the run lock atomically, so one person can't run code in parallel.
  const claimed = await InterviewSession.findOneAndUpdate(
    {
      _id: session._id,
      userId,
      runCount: { $lt: MAX_RUNS_PER_INTERVIEW },
      $or: [{ runLockedUntil: null }, { runLockedUntil: { $lte: now } }],
    },
    { $set: { runLockedUntil: new Date(now.getTime() + RUN_LOCK_MS) }, $inc: { runCount: 1 } },
  );
  if (!claimed) {
    const maxed = (session.runCount ?? 0) >= MAX_RUNS_PER_INTERVIEW;
    throw new HttpError(429, maxed ? "run_limit_reached" : "run_in_progress", maxed ? "You've reached the run limit for this interview." : "Your last run is still going.");
  }

  try {
    if (code !== session.latestCode) {
      await InterviewSession.updateOne(
        { _id: session._id, userId },
        { $set: { latestCode: code, codeChangedAt: now, snapshotAt: now, snapshotDue: false } },
      );
      await appendEvent(session, "code-snapshot", snapshotData(code), now);
    } else {
      await logPendingSnapshot(ctx, session, true);
    }

    const result = await runWithFallback(ctx, session, code, kind, customArgs);
    const finished = ctx.now();
    await InterviewSession.updateOne(
      { _id: session._id, userId },
      { $set: { latestRun: result, "director.lastActivityAt": finished } },
    );
    await notePartRun(session, result, finished);
    await appendEvent(session, "test-run", { ...summarizeRun(result), summary: describeRun(result) }, finished);
    return result;
  } finally {
    await InterviewSession.updateOne({ _id: session._id }, { $set: { runLockedUntil: null } });
  }
}

async function runWithFallback(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  code: string,
  kind: RunKind,
  customArgs?: unknown[],
): Promise<TestRunResult> {
  try {
    let custom: TestCase | undefined;
    if (customArgs) {
      const answer = await answerCustom(ctx.runner, session._id.toString(), currentPart(session).def, customArgs);
      if ("wrong" in answer) throw new HttpError(400, "invalid_input", answer.wrong);
      custom = { args: customArgs, expected: answer.expected };
    }
    return await runTests(ctx.runner, {
      sessionId: session._id.toString(),
      problemId: session.problemId!,
      partIndex: session.partIndex ?? 0,
      language: session.language!,
      code,
      kind,
      custom,
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error("[runs] runner failed:", error);
    throw new HttpError(503, "runner_unavailable", "The code runner is unavailable right now. Try again in a moment.");
  }
}

function summarizeRun(run: TestRunResult) {
  return {
    kind: run.kind,
    part: run.part ?? 0,
    passed: run.passed,
    total: run.total,
    loadError: run.loadError,
    timedOut: run.timedOut,
    statuses: run.cases.map((c) => c.status),
  };
}

/**
 * Ends the interview once, whoever asks first: the person, the clock or the
 * sweeper. Runs the final tests, frees the sandbox, refunds very short
 * interviews and hands over to the report.
 */
export async function endInterview(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  reason: "finished" | "time" | "abandoned" | "technical",
  onEnd?: EndHook,
): Promise<InterviewSessionDoc> {
  const now = ctx.now();
  const ended = await InterviewSession.findOneAndUpdate(
    { _id: session._id, userId: session.userId, status: "in-progress" },
    { $set: { status: "completed", endedAt: now, endReason: reason, "director.pendingMove": null } },
    { returnDocument: "after", lean: true },
  );
  if (!ended) return (await InterviewSession.findById(session._id).lean<InterviewSessionDoc>())!;
  let doc = ended as unknown as InterviewSessionDoc;
  await logPendingSnapshot(ctx, doc, true);

  if (doc.latestCode && doc.problemId && doc.language) {
    try {
      const final = await runTests(ctx.runner, {
        sessionId: doc._id.toString(),
        problemId: doc.problemId,
        partIndex: doc.partIndex ?? 0,
        language: doc.language,
        code: doc.latestCode,
        kind: "final",
      });
      await InterviewSession.updateOne({ _id: doc._id }, { $set: { latestRun: final } });
      await notePartRun(doc, final, now);
      await appendEvent(doc, "test-run", { ...summarizeRun(final), summary: describeRun(final) }, now);
      doc = { ...doc, latestRun: final };
    } catch (error) {
      console.error("[end] final run failed:", error);
    }
  }
  await ctx.runner.release(doc._id.toString()).catch(() => undefined);

  onEnd?.(doc);
  const after = ctx.afterEnd?.(doc).catch((error) => console.error("[end] follow-up failed:", error));
  if (ctx.waitForBackground) await after;
  return doc;
}

export async function endByRequest(ctx: ServerContext, userId: string, id: string, body: unknown, onEnd?: EndHook) {
  const { reason } = EndBody.parse(body ?? {});
  const session = await loadOwned(userId, id);
  if (session.status === "created") {
    await InterviewSession.updateOne({ _id: session._id, userId, status: "created" }, { $set: { status: "abandoned" } });
    return toDto(await loadOwned(userId, id));
  }
  if (session.status !== "in-progress") return toDto(session);
  return toDto(await endInterview(ctx, session, reason, onEnd));
}
