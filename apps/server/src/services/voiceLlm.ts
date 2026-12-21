import { createHmac, timingSafeEqual } from "node:crypto";
import express, { type Request, type Response } from "express";
import helmet from "helmet";
import { isValidObjectId } from "mongoose";
import type { ServerContext } from "../context";
import { SYSTEM_NOTE_PREFIX } from "@interviewer/shared";
import { interviewerBrief, NEXT_PART_MARKER, workText } from "../interviewer/record";
import { resumeSection } from "../interviewer/prompts";
import type { ChatMessage } from "../llm";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { transcriptLines } from "./conversation";
import { advancePart } from "./parts";

/**
 * Voice design "server": ElevenLabs listens and speaks, and asks this route
 * for the words. It sends the conversation so far in OpenAI's chat format and
 * expects the reply streamed back the same way. Each reply is written by the
 * interviewer model with the record (the candidate's current code, latest run
 * and the clock) read fresh, so it can never answer from an old copy.
 */

const MAX_REPLY_TOKENS = 300;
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

/**
 * Passes a reply through, watching for the marker that means "move to the next
 * part". Text before the marker is passed on; the marker and anything after it
 * are not. Returns whether the marker was seen.
 */
export async function* untilMarker(pieces: AsyncIterable<string>, seen: { marker: boolean; said: string }): AsyncIterable<string> {
  let held = "";
  for await (const piece of pieces) {
    held += piece;
    const at = held.indexOf(NEXT_PART_MARKER);
    if (at >= 0) {
      seen.marker = true;
      held = held.slice(0, at);
      break;
    }
    // Keep back any ending that could still turn into the marker.
    let keep = 0;
    for (let n = Math.min(held.length, NEXT_PART_MARKER.length - 1); n > 0; n--) {
      if (NEXT_PART_MARKER.startsWith(held.slice(-n))) {
        keep = n;
        break;
      }
    }
    const out = held.slice(0, held.length - keep);
    held = held.slice(held.length - keep);
    if (out) {
      seen.said += out;
      yield out;
    }
  }
  const rest = held.trimEnd();
  if (rest.trim()) {
    seen.said += rest;
    yield rest;
  }
}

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

  const seen = { marker: false, said: "" };
  yield* untilMarker(write(session, null), seen);
  if (!seen.marker) return;
  // ElevenLabs asks for replies it may never speak. Only move the candidate on for one it is still waiting for.
  if (!stillWanted()) return;

  const moved = await advancePart(ctx, session);
  const already = seen.said.trim() ? ` You have just said: "${seen.said.trim()}" Carry on from there without repeating it.` : "";
  const note = `${moved.text}${already} Do not write ${NEXT_PART_MARKER} in this reply.`;
  if (seen.said.trim() && !/\s$/.test(seen.said)) yield " ";
  yield* untilMarker(write(moved.session, note), { marker: false, said: "" });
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
    for await (const piece of replyWords(ctx, session, req.body.messages ?? [], () => open)) {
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
