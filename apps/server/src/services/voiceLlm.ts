import { createHmac, timingSafeEqual } from "node:crypto";
import express, { type Request, type Response } from "express";
import helmet from "helmet";
import { isValidObjectId } from "mongoose";
import type { ServerContext } from "../context";
import { SYSTEM_NOTE_PREFIX } from "@interviewer/shared";
import { BOARD_CLOSE, BOARD_OPEN, interviewerBrief, NEXT_PART_MARKER, workText } from "../interviewer/record";
import { resumeSection } from "../interviewer/prompts";
import type { ChatMessage } from "../llm";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { transcriptLines } from "./conversation";
import { showOnBoard } from "./board";
import { advancePart, askedToLeave, canStartNext, currentPart, leaveQuestion, markSections, SECTION_SIGNAL, toSignal, unfinishedSections, type Section, type SectionSignal } from "./parts";
import { countReply } from "./usage";

/**
 * Voice design "server": ElevenLabs listens and speaks, and asks this route
 * for the words. It sends the conversation so far in OpenAI's chat format and
 * expects the reply streamed back the same way. Each reply is written by the
 * interviewer model with the record (the candidate's current code, latest run
 * and the clock) read fresh, so it can never answer from an old copy.
 */

// Room for a few spoken sentences plus a small example for the board.
const MAX_REPLY_TOKENS = 450;
// A candidate often says a line as they type it, and stops talking before they stop typing.
// A reply written at that instant would be about half a line. So while saves are still
// arriving, the reply waits for a short pause in them, up to a limit.
const TYPING_QUIET_MS = 900;
const TYPING_MAX_WAIT_MS = 2000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The session once the candidate's typing has paused (or the wait ran out). */
export async function onceTypingPauses(ctx: ServerContext, session: InterviewSessionDoc): Promise<InterviewSessionDoc> {
  const limit = ctx.typingWaitMs ?? TYPING_MAX_WAIT_MS;
  const began = Date.now();
  let doc = session;
  for (;;) {
    const quiet = doc.codeChangedAt ? ctx.now().getTime() - doc.codeChangedAt.getTime() : Infinity;
    const left = limit - (Date.now() - began);
    if (quiet >= TYPING_QUIET_MS || left <= 0) return doc;
    await sleep(Math.min(TYPING_QUIET_MS - quiet + 20, left, 300));
    doc = (await InterviewSession.findById(session._id).lean<InterviewSessionDoc>()) ?? doc;
  }
}

const LIMIT_LINE = "We've covered as much as we can in this interview. Press End interview to see your feedback.";
const FALLBACK_LINE = "Sorry, give me one second. Could you say that again?";

const sign = (secret: string, id: string) => createHmac("sha256", secret).update(`voice-llm:${id}`).digest("hex").slice(0, 32);

/** A reference to an interview that only this server can make. */
export const sessionToken = (secret: string, id: string) => `${id}.${sign(secret, id)}`;

export function readSessionToken(secret: string, token: string): string | null {
  const [id, signature] = token.split(".");
  if (!id || !signature || !isValidObjectId(id)) return null;
  const expected = Buffer.from(sign(secret, id));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}

interface IncomingMessage {
  role?: string;
  content?: string | { type?: string; text?: string }[] | null;
}

const textOf = (message: IncomingMessage): string =>
  typeof message.content === "string"
    ? message.content
    : Array.isArray(message.content)
      ? message.content.map((part) => part.text ?? "").join("")
      : "";

/** Finds the interview: ElevenLabs passes our reference alongside the messages, and it is also in the system message. */
function findReference(body: { messages?: IncomingMessage[]; elevenlabs_extra_body?: { session?: unknown } }): string | null {
  const extra = body.elevenlabs_extra_body?.session;
  if (typeof extra === "string") return extra;
  for (const message of body.messages ?? []) {
    if (message.role !== "system") continue;
    const match = /\[session:([\w.]+)\]/.exec(textOf(message));
    if (match) return match[1]!;
  }
  return null;
}

/** The spoken conversation as the model needs it: starts with the candidate's side, turns alternate, and the record is attached to the last one. */
export function toReplyMessages(incoming: IncomingMessage[], record: string): ChatMessage[] {
  const messages: ChatMessage[] = [{ role: "user", content: "(The interview starts.)" }];
  for (const message of incoming) {
    if (message.role !== "user" && message.role !== "assistant") continue;
    const text = textOf(message).trim();
    if (!text) continue;
    const last = messages[messages.length - 1]!;
    if (last.role === message.role) last.content += `\n${text}`;
    else messages.push({ role: message.role, content: text });
  }
  const last = messages[messages.length - 1]!;
  if (last.role === "user") last.content += `\n\n${record}`;
  else messages.push({ role: "user", content: `(The candidate hasn't said anything more.)\n\n${record}` });
  return messages;
}

export interface Seen {
  marker: boolean;
  said: string;
  signals?: SectionSignal[];
  ask?: Section;
}

/**
 * Passes a reply through, keeping what isn't meant to be spoken:
 * - Text between the board markers goes to `onBoard` instead of being passed on.
 * - The "move to the next part" marker ends the reply: text before it is passed
 *   on, the marker and anything after it are not. `seen.marker` says it was found.
 * - Section signals are collected in `seen.signals`. One that leaves a section
 *   incomplete before the candidate agreed ends the reply: `seen.ask` names it.
 */
export async function* untilMarker(
  pieces: AsyncIterable<string>,
  seen: Seen,
  onBoard?: (text: string) => Promise<void> | void,
  mayLeave: (section: Section) => boolean = () => true,
): AsyncIterable<string> {
  let held = "";
  let inBoard = false;
  const say = function* (piece: string) {
    // Nothing is spoken yet: don't open with the blank line left around a board block.
    const text = seen.said ? piece : piece.replace(/^\s+/, "");
    if (!text) return;
    seen.said += text;
    yield text;
  };
  reading: for await (const piece of pieces) {
    held += piece;
    for (;;) {
      if (inBoard) {
        const end = held.indexOf(BOARD_CLOSE);
        if (end < 0) break;
        await onBoard?.(held.slice(0, end));
        held = held.slice(end + BOARD_CLOSE.length).replace(/^\s+/, "");
        inBoard = false;
        continue;
      }
      const signal = SECTION_SIGNAL.exec(held);
      if (signal && ![NEXT_PART_MARKER, BOARD_OPEN].some((m) => held.slice(0, signal.index).includes(m))) {
        yield* say(held.slice(0, signal.index));
        held = held.slice(signal.index + signal[0].length);
        const read = toSignal(signal);
        if (read.status === "incomplete" && !mayLeave(read.section)) {
          seen.ask = read.section;
          held = "";
          break reading;
        }
        (seen.signals ??= []).push(read);
        continue;
      }
      const next = held.indexOf(NEXT_PART_MARKER);
      const board = held.indexOf(BOARD_OPEN);
      if (board >= 0 && (next < 0 || board < next)) {
        yield* say(held.slice(0, board));
        held = held.slice(board + BOARD_OPEN.length);
        inBoard = true;
        continue;
      }
      if (next >= 0) {
        seen.marker = true;
        held = held.slice(0, next);
        break reading;
      }
      // Keep back any ending that could still turn into a marker.
      const keep = UNFINISHED_MARKER.exec(held)?.[0].length ?? 0;
      yield* say(held.slice(0, held.length - keep));
      held = held.slice(held.length - keep);
      break;
    }
  }
  if (inBoard) {
    // The reply ended before the closing marker: it is still board text, never speech.
    await onBoard?.(held);
    return;
  }
  const rest = held.replace(CUT_OFF_MARKER, "").trimEnd();
  if (rest.trim()) yield* say(rest);
}

const UNFINISHED_MARKER = /\[(\[[a-z_:\d]*\]?)?$/;
const CUT_OFF_MARKER = /\[\[[a-z_:]+\]?$/;

async function* replyWords(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  incoming: IncomingMessage[],
  stillWanted: () => boolean,
): AsyncIterable<string> {
  if (!ctx.llm) {
    yield "Thanks. Keep going and talk me through your thinking as you work.";
    return;
  }
  const llm = ctx.llm;
  // After a dropped call ElevenLabs starts a new conversation, so what was said before comes from our record.
  const earlier = (session.voiceTokens ?? 0) > 1 ? resumeSection(await transcriptLines(session._id.toString(), 30)) : "";
  const write = (doc: InterviewSessionDoc, note: string | null): AsyncIterable<string> => {
    const now = ctx.now();
    const messages = toReplyMessages(incoming, workText(doc, now));
    if (note) messages[messages.length - 1]!.content += `\n${SYSTEM_NOTE_PREFIX} ${note}`;
    const input = { role: "conversation" as const, system: interviewerBrief(doc, "server", now) + earlier, messages, maxTokens: MAX_REPLY_TOKENS };
    if (llm.chatStream) return llm.chatStream(input);
    return (async function* () {
      yield await llm.chat(input);
    })();
  };

  // ElevenLabs asks for replies it may never speak. Only one it is still waiting for may change the candidate's screen.
  let current = session;
  const onBoard = async (text: string) => {
    if (stillWanted()) await showOnBoard(ctx, current, text);
  };
  const lastSaid = [...incoming].reverse().find((m) => m.role === "assistant");
  const lastHeard = incoming.at(-1);
  const answering = lastHeard?.role === "user" && !textOf(lastHeard).trimStart().startsWith(SYSTEM_NOTE_PREFIX);
  const seen: Seen = { marker: false, said: "" };
  yield* untilMarker(write(session, null), seen, onBoard, (section) => answering && lastSaid !== undefined && askedToLeave(section, textOf(lastSaid)));
  if (!stillWanted()) return;
  const gap = seen.said.trim() && !/\s$/.test(seen.said) ? " " : "";
  if (seen.ask) {
    yield gap + leaveQuestion(seen.ask);
    return;
  }

  // A section finishes only on something the candidate said, never on a note from the interview system.
  const marked = answering && seen.signals ? await markSections(ctx, session, seen.signals) : session;
  const silent = !seen.said.trim();
  // A reply that asks something waits for the answer: the part can change next time.
  if (seen.said.includes("?") || (!seen.marker && !silent)) return;
  if (!seen.marker && !(currentPart(marked).passed && canStartNext(marked, ctx.now()) && unfinishedSections(marked).length === 0)) {
    // Only signals and nothing to hear: have the words written.
    yield* untilMarker(write(marked, "Your signal is recorded. Now write what you say to the candidate, with no signals."), { marker: false, said: "" }, onBoard);
    return;
  }

  const moved = await advancePart(ctx, marked);
  const already = seen.said.trim() ? ` You have just said: "${seen.said.trim()}" Carry on from there without repeating it.` : "";
  const note = `${moved.text}${already} Do not write ${NEXT_PART_MARKER} in this reply.`;
  if (gap) yield gap;
  current = moved.session;
  yield* untilMarker(write(moved.session, note), { marker: false, said: "" }, onBoard);
}

function chunk(id: string, delta: Record<string, unknown>, finish: string | null = null): string {
  const body = { id, object: "chat.completion.chunk", created: Math.floor(Date.now() / 1000), model: "interviewer", choices: [{ index: 0, delta, finish_reason: finish }] };
  return `data: ${JSON.stringify(body)}\n\n`;
}

async function handle(ctx: ServerContext, secret: string, req: Request, res: Response) {
  const given = Buffer.from(/^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "");
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    res.status(401).json({ error: { message: "Unauthorized" } });
    return;
  }
  const reference = findReference(req.body ?? {});
  const id = reference ? readSessionToken(ctx.signingSecret, reference) : null;
  const session = id ? await InterviewSession.findById(id).lean<InterviewSessionDoc>() : null;
  if (!session || session.status !== "in-progress" || session.engine !== "server") {
    res.status(404).json({ error: { message: "No interview in progress for this call" } });
    return;
  }

  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  const replyId = `chatcmpl-${session._id}-${Date.now()}`;
  const started = Date.now();
  let firstAt: number | null = null;
  let words = "";
  let open = true;
  res.on("close", () => {
    open = false;
  });
  try {
    const settled = await onceTypingPauses(ctx, session);
    const reply = (await countReply(session)) ? replyWords(ctx, settled, req.body.messages ?? [], () => open) : [LIMIT_LINE];
    for await (const piece of reply) {
      if (!piece) continue;
      firstAt ??= Date.now();
      res.write(chunk(replyId, words ? { content: piece } : { role: "assistant", content: piece }));
      words += piece;
    }
  } catch (error) {
    console.error("[voice-llm] reply failed:", error);
  }
  if (!words) res.write(chunk(replyId, { role: "assistant", content: FALLBACK_LINE }));
  res.write(chunk(replyId, {}, "stop"));
  res.write("data: [DONE]\n\n");
  res.end();
  // The number to watch when judging this design: how long before the interviewer starts to answer.
  console.log(`[voice-llm] ${session._id}: first words after ${firstAt ? firstAt - started : "-"} ms, done after ${Date.now() - started} ms, ${words.length} chars`);
}

export function createVoiceLlmApp(ctx: ServerContext, secret: string) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(express.json({ limit: "2mb" }));
  app.post(["/chat/completions", "/v1/chat/completions"], (req, res) => {
    handle(ctx, secret, req, res).catch((error) => {
      console.error("[voice-llm] request failed:", error);
      if (!res.headersSent) res.status(500).json({ error: { message: "Server error" } });
      else res.end();
    });
  });
  app.use((_req, res) => {
    res.status(404).json({ error: { message: "Not found" } });
  });
  return app;
}
