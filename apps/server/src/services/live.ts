import { randomUUID } from "node:crypto";
import { getMode, MAX_HINTS, type HintResult, type LiveState, type Move } from "@interviewer/shared";
import { z } from "zod";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import { decide, sanitize, scriptedDecision, SILENCE_MS, type DirectorDecision } from "../interviewer/director";
import { InterviewEvent } from "../models/interviewEvent";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { workText } from "../interviewer/record";
import { interviewerTurn, toLine, transcriptLines } from "./conversation";
import { appendEvent } from "./events";
import { endIfExpired, logPendingSnapshot, type EndHook } from "./interview";
import { advancePart, currentPart, sectionsLine, WRAP_UP_MS } from "./parts";
import { loadOwned, toDto } from "./sessions";
import { countReply, replyLimitReached } from "./usage";

export const MOVE_TTL_MS = 3 * 60_000;
export const DIRECTOR_GAP_MS = 45_000;
export const TEN_MINUTE_WARNING_MS = 10 * 60_000;
/** The new voice designs: how long the candidate is idle before a check-in, and the least time between nudges. */
export const STALL_MS = 2 * 60_000;
export const NUDGE_GAP_MS = 60_000;

const AckBody = z.strictObject({ delivered: z.boolean() });
const HintBody = z.strictObject({ reason: z.string().max(300).default("") });

/** One director or delivery job per interview at a time, in this process. */
const working = new Set<string>();

function background(ctx: ServerContext, key: string, job: () => Promise<void>): Promise<void> {
  if (working.has(key)) return Promise.resolve();
  working.add(key);
  const run = job()
    .catch((error) => console.error("[director] job failed:", error))
    .finally(() => working.delete(key));
  return ctx.waitForBackground ? run : Promise.resolve();
}

const reload = (id: { toString(): string }) => InterviewSession.findById(id.toString()).lean<InterviewSessionDoc>() as Promise<InterviewSessionDoc>;

async function liveState(ctx: ServerContext, session: InterviewSessionDoc): Promise<LiveState> {
  const move = session.director?.pendingMove;
  const fresh = move && ctx.now().getTime() - move.createdAt.getTime() < MOVE_TTL_MS;
  return {
    status: session.status,
    phase: session.phase ?? null,
    partIndex: session.partIndex ?? 0,
    board: { shown: session.board?.shown ?? "", version: session.board?.version ?? 0 },
    deadlineAt: session.deadlineAt?.toISOString() ?? null,
    serverNow: ctx.now().toISOString(),
    pendingMove: fresh && move ? { id: move.id, kind: move.kind as Move["kind"], say: move.say, phase: move.phase ?? null, hintLevel: move.hintLevel ?? null, urgent: move.urgent ?? false } : null,
    hintsUsed: session.hintsUsed ?? 0,
    maxHints: MAX_HINTS,
    transcriptCount: await InterviewEvent.countDocuments({ sessionId: session._id.toString(), type: "transcript" }),
  };
}

/**
 * Sets the pending move if there is none (or it went stale). Urgent moves
 * replace whatever is pending. Returns the move, or null if one was pending.
 */
async function offerMove(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  move: Omit<Move, "id">,
  reason: string,
  extraSet: Record<string, unknown> = {},
  extraFilter: Record<string, unknown> = {},
): Promise<Move | null> {
  const now = ctx.now();
  const full: Move = { ...move, id: randomUUID() };
  const free = move.urgent
    ? {}
    : { $or: [{ "director.pendingMove": null }, { "director.pendingMove.createdAt": { $lte: new Date(now.getTime() - MOVE_TTL_MS) } }] };
  const updated = await InterviewSession.findOneAndUpdate(
    { _id: session._id, status: "in-progress", ...free, ...extraFilter },
    { $set: { "director.pendingMove": { ...full, createdAt: now, reason }, ...extraSet } },
    { returnDocument: "after", lean: true },
  );
  if (!updated) return null;
  const doc = updated as unknown as InterviewSessionDoc;
  await appendEvent(doc, "note", { text: `Director: ${move.say}`, kind: move.kind, reason }, now);
  if (doc.channel === "text") await background(ctx, `deliver:${doc._id}`, () => deliverInText(ctx, doc, full));
  return full;
}

/** Applies a delivered move: phase changes, hints and history. Only once per move. */
async function applyMove(ctx: ServerContext, session: InterviewSessionDoc, moveId: string, delivered: boolean) {
  const now = ctx.now();
  const claimed = await InterviewSession.findOneAndUpdate(
    { _id: session._id, "director.pendingMove.id": moveId },
    { $set: { "director.pendingMove": null } },
  ).lean<InterviewSessionDoc>();
  const move = claimed?.director?.pendingMove;
  if (!claimed || !move) return false;

  const history = { at: now, kind: move.kind, say: move.say, outcome: delivered ? "delivered" : "dropped" };
  await InterviewSession.updateOne({ _id: session._id }, { $push: { "director.history": { $each: [history], $slice: -30 } } });
  if (!delivered) return true;

  if (move.kind === "phase" && move.phase) await setPhase(ctx, claimed, move.phase, "director");
  if (move.kind === "hint") await takeHint(ctx, claimed, "director");
  return true;
}

async function setPhase(ctx: ServerContext, session: InterviewSessionDoc, phase: string, by: string) {
  const phases = getMode(session.mode).phases.map((p) => p.id);
  const fresh = await reload(session._id);
  if (phases.indexOf(phase) <= phases.indexOf(fresh.phase ?? "")) return;
  const now = ctx.now();
  await InterviewSession.updateOne({ _id: session._id }, { $set: { phase, "director.phaseStartedAt": now } });
  await appendEvent(session, "phase-change", { from: fresh.phase, to: phase, by }, now);
}

/** Uses up the next hint level, atomically. Returns null when none are left. */
async function takeHint(ctx: ServerContext, session: InterviewSessionDoc, by: string): Promise<{ level: number; text: string } | null> {
  const updated = await InterviewSession.findOneAndUpdate(
    { _id: session._id, hintsUsed: { $lt: MAX_HINTS } },
    { $inc: { hintsUsed: 1 } },
    { returnDocument: "after", lean: true },
  );
  if (!updated) return null;
  const level = (updated as unknown as InterviewSessionDoc).hintsUsed;
  const text = currentPart(updated as unknown as InterviewSessionDoc).def.hints[level - 1]!;
  await appendEvent(session, "hint", { level, text, by }, ctx.now());
  return { level, text };
}

/** Text mode: the interviewer says the move right away, in its own words. */
async function deliverInText(ctx: ServerContext, session: InterviewSessionDoc, move: Move) {
  let note = move.say;
  if (move.kind === "hint") {
    const level = (session.hintsUsed ?? 0) + 1;
    const text = currentPart(session).def.hints[level - 1];
    if (text) note = `${move.say} Offer this hint as a guiding question, in your own words: ${text}`;
  }
  await interviewerTurn(ctx, session, note);
  await applyMove(ctx, session, move.id, true);
}

/**
 * Looks at the clock and the evidence log and prepares the next move. Time
 * rules are fixed; everything else is the director's call. Cheap to call on
 * every poll: the LLM runs at most every 45 seconds, in the background.
 */
export async function tick(ctx: ServerContext, session: InterviewSessionDoc, onEnd?: EndHook): Promise<InterviewSessionDoc> {
  if (await endIfExpired(ctx, session, onEnd)) return reload(session._id);
  if (session.status !== "in-progress" || !session.deadlineAt) return session;

  await logPendingSnapshot(ctx, session);

  const now = ctx.now();
  const left = session.deadlineAt.getTime() - now.getTime();
  const phases = getMode(session.mode).phases;
  const last = phases[phases.length - 1]!;
  const warnings = session.director?.warningsSent ?? [];

  if (left <= WRAP_UP_MS && !warnings.includes(3)) {
    await InterviewSession.updateOne({ _id: session._id }, { $addToSet: { "director.warningsSent": 3 } });
    if (session.phase !== last.id) await setPhase(ctx, session, last.id, "clock");
    await offerMove(ctx, await reload(session._id), {
      kind: "time",
      say: "Time is almost up. Wrap up now: ask them to sum up their solution and its complexity in a sentence or two, then ask if they have any questions.",
      phase: null,
      hintLevel: null,
      urgent: true,
    }, "three minutes left");
    return reload(session._id);
  }

  if (left <= TEN_MINUTE_WARNING_MS && !warnings.includes(10)) {
    const offered = await offerMove(
      ctx,
      session,
      { kind: "time", say: "Mention that about ten minutes are left. If they haven't finished coding and testing, steer them toward that; otherwise carry on with the current discussion.", phase: null, hintLevel: null, urgent: false },
      "ten minutes left",
      { "director.warningsSent": [...warnings, 10] },
      { "director.warningsSent": { $ne: 10 } },
    );
    if (offered) return reload(session._id);
  }

  const pending = session.director?.pendingMove;
  if (pending && now.getTime() - pending.createdAt.getTime() < MOVE_TTL_MS) return session;

  // In text chat, a part that has passed is on its way to the next part or the end, so the director has nothing to add.
  if (session.engine || (session.channel === "text" && currentPart(session).passed)) return nudgeByRules(ctx, session, now);

  const lastRun = session.director?.lastRunAt;
  if (lastRun && now.getTime() - lastRun.getTime() < DIRECTOR_GAP_MS) return session;

  const silentMs = now.getTime() - (session.director?.lastActivityAt ?? session.startedAt ?? now).getTime();
  const phaseMs = now.getTime() - (session.director?.phaseStartedAt ?? session.startedAt ?? now).getTime();
  const since = lastRun ?? session.startedAt ?? now;
  const [newRuns, newLines] = await Promise.all([
    InterviewEvent.countDocuments({ sessionId: session._id.toString(), type: "test-run", createdAt: { $gte: since } }),
    InterviewEvent.countDocuments({ sessionId: session._id.toString(), type: "transcript", "data.speaker": "candidate", createdAt: { $gte: since } }),
  ]);
  const phaseTarget = (phases.find((p) => p.id === session.phase)?.targetMinutes ?? 5) * 60_000;
  const due = newRuns > 0 || newLines >= 3 || silentMs > SILENCE_MS || (phaseMs > phaseTarget && newLines > 0);
  if (!due) return session;

  await InterviewSession.updateOne({ _id: session._id }, { $set: { "director.lastRunAt": now } });
  await background(ctx, `director:${session._id}`, async () => {
    const lines = await transcriptLines(session._id.toString(), 40);
    const input = { session, lines, now, silentMs, phaseMs };
    const decision = sanitize(ctx.llm ? await decide(ctx.llm, input) : scriptedDecision(input), session, ctx.now());
    if (decision) await offerDecision(ctx, session, decision);
  });
  return reload(session._id);
}

/**
 * The new voice designs have no director, and text chat has none once a part has passed. The server only notices moments an
 * interviewer would react to and passes on the fact; the interviewer decides
 * what, if anything, to say.
 */
async function nudgeByRules(ctx: ServerContext, session: InterviewSessionDoc, now: Date): Promise<InterviewSessionDoc> {
  const last = session.director?.lastRunAt ?? session.startedAt ?? now;
  const sinceLast = now.getTime() - last.getTime();
  const run = await InterviewEvent.findOne({ sessionId: session._id.toString(), type: "test-run", createdAt: { $gt: last } })
    .sort({ createdAt: -1 })
    .lean<{ data: { passed: number; total: number; kind: string; summary: string; part?: number } }>();

  let say: string | null = null;
  let reason = "";
  if (run) {
    const { passed, total, kind, summary } = run.data;
    const part = currentPart(session);
    const state = session.parts?.[part.index];
    if (passed === total && kind === "hidden") {
      // Said once per part: running the same passing tests again is not news.
      if (state && !state.announced && (run.data.part ?? 0) === part.index) {
        await InterviewSession.updateOne({ _id: session._id }, { $set: { [`parts.${part.index}.announced`]: true } });
        const then = part.hasNext
          ? "move on to the next part, which is prepared. Don't ask whether they want it."
          : "wrap up: this is the last part, and finishing early is fine.";
        say = `Part ${part.index + 1}'s hidden tests all pass. That alone doesn't cover testing. Sections: ${sectionsLine(session)}. Carry on with one unfinished section at a time, the one they're on or ask for first. Don't bring up complexity while they're still testing. Once both are finished, ${then}`;
        reason = "hidden tests passed";
      }
    } else if (passed < total && sinceLast >= NUDGE_GAP_MS) {
      say = `The candidate just ran their code and it didn't fully pass. ${summary} If they seem unsure why, ask a question that helps them find the cause themselves; don't name the bug. If they're already on it, stay quiet.`;
      reason = "tests failed";
    }
  } else {
    const idle = now.getTime() - (session.director?.lastActivityAt ?? session.startedAt ?? now).getTime();
    if (idle >= STALL_MS && sinceLast >= STALL_MS) {
      say = `The candidate hasn't typed, run anything or spoken for about ${Math.round(idle / 60_000)} minutes. Check in gently: ask what they're thinking about, or invite them to talk through where they are.`;
      reason = "stalled";
    }
  }
  if (!say) return session;

  await InterviewSession.updateOne({ _id: session._id }, { $set: { "director.lastRunAt": now } });
  await offerMove(ctx, session, { kind: "say", say, phase: null, hintLevel: null, urgent: false }, reason);
  return reload(session._id);
}

/** The interviewer asks to move the candidate to the next part (the agent's next_part tool). */
export async function nextPart(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  const result = await advancePart(ctx, session);
  return { result: { advanced: result.advanced, text: result.text }, session: toDto(result.session) };
}

/** The record, for the agent's look_at_work tool. */
export async function getWork(ctx: ServerContext, userId: string, id: string): Promise<string> {
  return workText(await loadOwned(userId, id), ctx.now());
}

async function offerDecision(ctx: ServerContext, session: InterviewSessionDoc, decision: DirectorDecision) {
  const base = { say: decision.say, phase: null, hintLevel: null, urgent: false };
  if (decision.action === "advance-phase") {
    await offerMove(ctx, session, { ...base, kind: "phase", phase: decision.nextPhase }, decision.reason);
  } else if (decision.action === "offer-hint") {
    await offerMove(ctx, session, { ...base, kind: "hint", hintLevel: (session.hintsUsed ?? 0) + 1 }, decision.reason);
  } else {
    await offerMove(ctx, session, { ...base, kind: "say" }, decision.reason);
  }
}

export async function getLive(ctx: ServerContext, userId: string, id: string, onEnd?: EndHook): Promise<LiveState> {
  const session = await loadOwned(userId, id);
  return liveState(ctx, await tick(ctx, session, onEnd));
}

/** Voice mode: the browser says the move was passed to the agent (or dropped). */
export async function ackMove(ctx: ServerContext, userId: string, id: string, moveId: string, body: unknown) {
  const { delivered } = AckBody.parse(body);
  const session = await loadOwned(userId, id);
  if (session.status !== "in-progress") throw new HttpError(409, "not_in_progress", "This interview isn't in progress.");
  return { applied: await applyMove(ctx, session, moveId, delivered) };
}

/** The candidate asks for a hint: by voice (the agent's tool) or with the button. */
export async function requestHint(ctx: ServerContext, userId: string, id: string, body: unknown) {
  const { reason } = HintBody.parse(body ?? {});
  const session = await loadOwned(userId, id);
  if (session.status !== "in-progress") throw new HttpError(409, "not_in_progress", "This interview isn't in progress.");
  if (session.channel === "text" && !(await countReply(session))) throw replyLimitReached();
  const hint = await takeHint(ctx, session, "candidate");
  const used = hint?.level ?? MAX_HINTS;
  const result: HintResult = hint
    ? { level: hint.level, text: hint.text, remaining: MAX_HINTS - used }
    : { level: null, text: "No hints are left. Encourage them to reason from a small example instead.", remaining: 0 };
  if (reason) await appendEvent(session, "note", { text: `Hint requested: ${reason}` }, ctx.now());
  if (session.channel !== "text") return { hint: result, lines: [] };

  const note = hint
    ? `The candidate asked for a hint. Give hint ${hint.level} of ${MAX_HINTS} as a guiding question, in your own words, without giving the solution: ${hint.text}`
    : result.text;
  const line = await interviewerTurn(ctx, session, note);
  return { hint: result, lines: [toLine(line)] };
}

/** Ends interviews whose time ran out while nobody was polling. */
export async function sweepExpired(ctx: ServerContext, onEnd?: EndHook): Promise<number> {
  const expired = await InterviewSession.find({ status: "in-progress", deadlineAt: { $lte: ctx.now() } })
    .limit(50)
    .lean<InterviewSessionDoc[]>();
  let ended = 0;
  for (const session of expired) {
    if (await endIfExpired(ctx, session, onEnd)) ended++;
  }
  return ended;
}
