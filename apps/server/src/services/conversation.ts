import {
  getMode,
  MAX_TRANSCRIPT_LINE,
  SYSTEM_NOTE_PREFIX,
  type EventDto,
  type TestRunResult,
  type TranscriptLine,
} from "@interviewer/shared";
import { z } from "zod";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import {
  firstMessage,
  interviewerPrompt,
  RESUME_FIRST_MESSAGE,
  resumeSection,
  workContext,
} from "../interviewer/prompts";
import { END_MARKER, interviewerBrief, NEXT_PART_MARKER, workText } from "../interviewer/record";
import type { ChatMessage } from "../llm";
import { InterviewEvent, type InterviewEventDoc } from "../models/interviewEvent";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { getProblem } from "../problems";
import { appendEvent } from "./events";
import { endIfExpired, endInterview, type EndHook } from "./interview";
import {
  advancePart,
  askedToLeave,
  canStartNext,
  currentPart,
  leaveQuestion,
  markSections,
  SECTION_SIGNAL,
  toSignal,
  unfinishedSections,
  WRAP_UP_MS,
  type SectionSignal,
} from "./parts";
import { loadOwned } from "./sessions";
import { countReply, replyLimitReached } from "./usage";
import { sessionToken } from "./voiceLlm";

/** Joining, plus two outages of five reconnect attempts each, with one to spare. Each can open a paid call. */
export const MAX_VOICE_TOKENS = 12;

const TranscriptBody = z.strictObject({
  lines: z
    .array(z.strictObject({ speaker: z.enum(["candidate", "interviewer"]), text: z.string().min(1).max(MAX_TRANSCRIPT_LINE) }))
    .min(1)
    .max(30),
});
const MessageBody = z.strictObject({ text: z.string().trim().min(1).max(MAX_TRANSCRIPT_LINE) });
const TokenBody = z.strictObject({ resume: z.boolean().default(false) });

async function loadLive(ctx: ServerContext, userId: string, id: string, onEnd?: EndHook): Promise<InterviewSessionDoc> {
  const session = await loadOwned(userId, id);
  if (session.status !== "in-progress") throw new HttpError(409, "not_in_progress", "This interview isn't in progress.");
  if (await endIfExpired(ctx, session, onEnd)) throw new HttpError(409, "not_in_progress", "Time is up for this interview.");
  return session;
}

export async function transcriptLines(sessionId: string, limit = 200): Promise<(TranscriptLine & { id: string })[]> {
  const docs = await InterviewEvent.find({ sessionId, type: "transcript" })
    .sort({ t: -1, _id: -1 })
    .limit(limit)
    .lean<InterviewEventDoc[]>();
  return docs.reverse().map((d) => ({ id: d._id.toString(), t: d.t, ...(d.data as { speaker: TranscriptLine["speaker"]; text: string }) }));
}

/** Saves what was said in a voice interview. Notes to the agent are never stored. */
export async function addTranscript(ctx: ServerContext, userId: string, id: string, body: unknown, onEnd?: EndHook) {
  const { lines } = TranscriptBody.parse(body);
  const session = await loadLive(ctx, userId, id, onEnd);
  const now = ctx.now();
  const saved: EventDto[] = [];
  for (const line of lines) {
    if (line.text.trimStart().startsWith(SYSTEM_NOTE_PREFIX)) continue;
    saved.push(await appendEvent(session, "transcript", { speaker: line.speaker, text: line.text.trim() }, now));
  }
  if (saved.some((e) => e.data.speaker === "candidate")) {
    await InterviewSession.updateOne({ _id: session._id }, { $set: { "director.lastActivityAt": now } });
  }
  return { saved: saved.length };
}

/** Mints a voice token. */
export async function voiceToken(ctx: ServerContext, userId: string, id: string, body: unknown, onEnd?: EndHook) {
  const { resume } = TokenBody.parse(body ?? {});
  if (!ctx.voice) throw new HttpError(503, "voice_not_configured", "Voice isn't set up on this server. Use text mode.");
  const session = await loadLive(ctx, userId, id, onEnd);
  if (session.channel !== "voice") throw new HttpError(409, "wrong_channel", "This interview is in text mode.");

  const counted = await InterviewSession.findOneAndUpdate(
    { _id: session._id, userId, voiceTokens: { $not: { $gte: MAX_VOICE_TOKENS } } },
    { $inc: { voiceTokens: 1 } },
  );
  if (!counted) throw new HttpError(429, "too_many_reconnects", "Too many voice reconnects. Switch to text to continue.");

  const now = ctx.now();
  const engine = session.engine ?? null;
  const history = resume ? await transcriptLines(session._id.toString(), 30) : [];
  let token: string;
  try {
    token = await ctx.voice.mintToken(engine);
  } catch (error) {
    console.error("[voice] token failed:", error);
    throw new HttpError(503, "voice_unavailable", "Voice is unavailable right now. Try again, or switch to text.");
  }
  const first = resume && history.length > 0 ? RESUME_FIRST_MESSAGE : firstMessage(getProblem(session.problemId!).title, ctx.limits.interviewMinutes);
  if (engine === "server") {
    // ElevenLabs only carries the words. The server writes each reply from the
    // record, and finds the interview by this signed reference.
    const reference = sessionToken(ctx.signingSecret, session._id.toString());
    return { token, engine, prompt: `[session:${reference}]`, firstMessage: first, context: "", extraBody: { session: reference } };
  }
  if (engine === "agent") {
    return { token, engine, prompt: interviewerBrief(session, "agent", now) + resumeSection(history), firstMessage: first, context: workText(session, now), extraBody: null };
  }
  return {
    token,
    engine,
    prompt: interviewerPrompt(session, "voice", now) + resumeSection(history),
    firstMessage: first,
    context: workContext(session.latestCode ?? null, (session.latestRun as TestRunResult | null) ?? null),
    extraBody: null,
  };
}

/** Switches a voice interview to text, for example when the mic fails. */
export async function switchToText(ctx: ServerContext, userId: string, id: string, onEnd?: EndHook) {
  const session = await loadLive(ctx, userId, id, onEnd);
  await InterviewSession.updateOne({ _id: session._id, userId }, { $set: { channel: "text" } });
  await appendEvent(session, "note", { text: "Switched from voice to text." }, ctx.now());
  return { channel: "text" as const };
}

/** Builds the chat history for text mode from the transcript. */
export function toChatMessages(lines: TranscriptLine[]): ChatMessage[] {
  const messages: ChatMessage[] = [{ role: "user", content: "(The interview starts.)" }];
  for (const line of lines) {
    const role = line.speaker === "interviewer" ? "assistant" : "user";
    const last = messages[messages.length - 1]!;
    if (last.role === role) last.content += `\n${line.text}`;
    else messages.push({ role, content: line.text });
  }
  return messages;
}

const busy = new Set<string>();

/**
 * Text mode: saves the candidate's message and replies as the interviewer.
 * `note` lets the director add a private instruction for this reply.
 */
export async function postMessage(
  ctx: ServerContext,
  userId: string,
  id: string,
  body: unknown,
  extras: { onEnd?: EndHook; privateNote?: (session: InterviewSessionDoc) => Promise<string | null> } = {},
) {
  const { text } = MessageBody.parse(body);
  const session = await loadLive(ctx, userId, id, extras.onEnd);
  if (busy.has(id)) throw new HttpError(429, "reply_in_progress", "The interviewer is still replying.");
  busy.add(id);
  try {
    if (!(await countReply(session))) throw replyLimitReached();
    const now = ctx.now();
    const candidate = await appendEvent(session, "transcript", { speaker: "candidate", text }, now);
    await InterviewSession.updateOne({ _id: session._id }, { $set: { "director.lastActivityAt": now } });
    const note = extras.privateNote ? await extras.privateNote(session) : null;
    const interviewer = await interviewerTurn(ctx, session, note, { answering: text, onEnd: extras.onEnd });
    return { lines: [candidate, interviewer].map(toLine) };
  } finally {
    busy.delete(id);
  }
}

/** A last check on the model: it may only end early for someone whose message could be asking to stop. */
const ASKS_TO_STOP = /\b(end|stop|finish|finished|done|quit|exit|leave|wrap|enough|bye|goodbye|go now|gotta go|call it)\b/i;
const GOODBYE = "That's everything from me. Thanks for working through this today. Your feedback is on its way.";
const CLOSE_NOTE = "The interview is over. If their last message needs an answer, give it in one sentence. Then say goodbye in one sentence. Don't ask anything.";

/**
 * Text chat: the interviewer's next turn, saved. The model may ask to finish a
 * section, to move to the next part or to end; this decides whether it can.
 */
export async function interviewerTurn(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  note: string | null,
  /** `answering`: the candidate's message this turn replies to, if any. */
  { answering = null, onEnd }: { answering?: string | null; onEnd?: EndHook } = {},
): Promise<EventDto> {
  let doc = (await InterviewSession.findById(session._id).lean<InterviewSessionDoc>()) ?? session;
  const now = ctx.now();
  const part = currentPart(doc);
  const next = canStartNext(doc, now);
  const previous = answering === null ? "" : ((await transcriptLines(doc._id.toString(), 6)).filter((l) => l.speaker === "interviewer").at(-1)?.text ?? "");

  let reply = ctx.llm ? await interviewerReply(ctx, doc, note) : await replyWithoutModel(ctx, doc, answering);
  const signals: SectionSignal[] = [];
  for (let match = SECTION_SIGNAL.exec(reply); match; match = SECTION_SIGNAL.exec(reply)) {
    signals.push(toSignal(match));
    reply = reply.replace(match[0], "");
  }
  const leaving = signals.find((s) => s.status === "incomplete" && !askedToLeave(s.section, previous));
  if (leaving) {
    reply = leaveQuestion(leaving.section);
  } else if (signals.length > 0) {
    // A section finishes only on something the candidate said, never on a note from the interview system.
    if (answering !== null) doc = await markSections(ctx, doc, signals);
    if (!reply.trim()) {
      reply =
        part.passed && next && unfinishedSections(doc).length === 0
          ? NEXT_PART_MARKER
          : await interviewerReply(ctx, doc, "Your signal is recorded. Now write what you say to the candidate, with no signals.");
    }
  }
  // A reply that asks something waits for the answer: the part can change next time.
  if (withoutMarkers(reply).includes("?")) reply = reply.replaceAll(NEXT_PART_MARKER, "");
  let ending = false;
  if (reply.includes(NEXT_PART_MARKER)) {
    const before = withoutMarkers(reply);
    const moved = await advancePart(ctx, doc);
    if (moved.advanced) await restartPhases(moved.session, now);
    const intro = await interviewerReply(
      ctx,
      moved.session,
      `${answering ? "If their last message needs an answer, give it in one sentence first. " : ""}${moved.text}${before ? ` You have just said: "${before}" Don't repeat it.` : ""} Do not write ${NEXT_PART_MARKER} in this reply.`,
      moved.advanced ? `Nice work. Part ${part.index + 2} is on your screen now. Take a moment to read it, then tell me how you'd approach it.` : undefined,
    );
    reply = [before, withoutMarkers(intro)].filter(Boolean).join("\n");
  } else if (reply.includes(END_MARKER)) {
    const left = doc.deadlineAt ? doc.deadlineAt.getTime() - now.getTime() : Infinity;
    ending = (part.passed && !next && unfinishedSections(doc).length === 0) || left <= WRAP_UP_MS || (answering !== null && ASKS_TO_STOP.test(answering));
    const said = withoutMarkers(reply);
    reply = ending
      ? said || (await interviewerReply(ctx, doc, CLOSE_NOTE, GOODBYE))
      : await interviewerReply(ctx, doc, "The interview isn't over. Carry on from where the candidate is, and don't say goodbye.");
  }

  const line = await appendEvent(doc, "transcript", { speaker: "interviewer", text: withoutMarkers(reply) || (ending ? GOODBYE : "Take your time, and tell me what you're thinking.") }, ctx.now());
  if (ending) await endInterview(ctx, doc, "finished", onEnd);
  return line;
}

const withoutMarkers = (text: string) =>
  text.replaceAll(NEXT_PART_MARKER, "").replaceAll(END_MARKER, "").replaceAll(new RegExp(SECTION_SIGNAL, "g"), "").trim();

/** Nobody can judge a section without a model, so once the tests pass each message finishes one, and the interview still moves on and ends. */
async function replyWithoutModel(ctx: ServerContext, doc: InterviewSessionDoc, answering: string | null): Promise<string> {
  const run = doc.latestRun as TestRunResult | null;
  // Someone who passed and then broke their code while improving it gets to finish that first.
  const settled = currentPart(doc).passed && run !== null && run.passed === run.total;
  if (answering !== null && settled) {
    const section = unfinishedSections(doc)[0];
    if (!section) return canStartNext(doc, ctx.now()) ? NEXT_PART_MARKER : END_MARKER;
    await markSections(ctx, doc, [{ status: "covered", section, part: null }]);
  }
  return interviewerReply(ctx, doc, null);
}

/** A new part starts again from its approach; the introductions are done. */
async function restartPhases(session: InterviewSessionDoc, now: Date) {
  const phase = getMode(session.mode).phases.find((p) => p.id === "approach")?.id;
  if (!phase || phase === session.phase) return;
  await InterviewSession.updateOne({ _id: session._id }, { $set: { phase, "director.phaseStartedAt": now } });
  await appendEvent(session, "phase-change", { from: session.phase, to: phase, by: "new part" }, now);
}

/** Writes a reply. `fallback` is said when the model can't be reached. */
async function interviewerReply(ctx: ServerContext, session: InterviewSessionDoc, note: string | null, fallback?: string): Promise<string> {
  if (!ctx.llm) {
    return fallback ?? "Thanks. Keep going and talk me through your thinking as you work. (The AI interviewer isn't set up on this server, so replies are limited.)";
  }
  const fresh = (await InterviewSession.findById(session._id).lean<InterviewSessionDoc>()) ?? session;
  const lines = await transcriptLines(session._id.toString(), 80);
  const messages = toChatMessages(lines);
  const last = messages[messages.length - 1]!;
  const context = workContext(fresh.latestCode ?? null, (fresh.latestRun as TestRunResult | null) ?? null);
  const suffix = `\n\n${context}${note ? `\n${SYSTEM_NOTE_PREFIX} ${note}` : ""}`;
  if (last.role === "user") last.content += suffix;
  else messages.push({ role: "user", content: `(No reply from the candidate yet.)${suffix}` });
  try {
    return await ctx.llm.chat({ role: "conversation", system: interviewerPrompt(fresh, "text", ctx.now()), messages, maxTokens: 400 });
  } catch (error) {
    console.error("[conversation] reply failed:", error);
    return fallback ?? "Sorry, I lost my train of thought for a second. Could you say that again?";
  }
}

/** Text mode starts with the interviewer's greeting in the transcript. */
export async function greetInText(ctx: ServerContext, session: InterviewSessionDoc) {
  const text = firstMessage(getProblem(session.problemId!).title, ctx.limits.interviewMinutes);
  await appendEvent(session, "transcript", { speaker: "interviewer", text }, ctx.now(), 0);
}

export async function getTranscript(userId: string, id: string) {
  const session = await loadOwned(userId, id);
  return transcriptLines(session._id.toString(), 500);
}

export const toLine = (event: EventDto): TranscriptLine & { id: string } => ({
  id: event.id,
  t: event.t,
  speaker: event.data.speaker as TranscriptLine["speaker"],
  text: String(event.data.text),
});
