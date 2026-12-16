import { mkdtemp, rm, writeFile, appendFile, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Request, Response } from "express";
import type { ServerContext } from "../context";
import { HttpError, notFound } from "../errors";
import { InterviewEvent } from "../models/interviewEvent";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { remuxWebm } from "../recording/remux";
import { signMedia, verifyMedia } from "../recording/signing";
import { loadOwned } from "./sessions";

export const MAX_CHUNK_BYTES = 25 * 1024 * 1024;
export const MAX_RECORDING_BYTES = 1500 * 1024 * 1024;
const MAX_CHUNKS = 2000;
const LINK_SECONDS = 60 * 60;

const prefix = (id: string) => `recordings/${id}`;
const chunkKey = (id: string, index: number) => `${prefix(id)}/chunks/${String(index).padStart(5, "0")}.webm`;
const finalKey = (id: string) => `${prefix(id)}/recording.webm`;

/** Starts (or, after a reload, continues) the screen recording. Needs consent from the start screen. */
export async function startRecording(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  if (session.status !== "in-progress") throw new HttpError(409, "not_in_progress", "This interview isn't in progress.");
  if (!session.recording?.consent) throw new HttpError(403, "no_consent", "Recording wasn't turned on for this interview.");
  const now = ctx.now();
  if (session.recording.status === "recording") return { nextIndex: session.recording.chunkCount ?? 0 };
  await InterviewSession.updateOne(
    { _id: session._id, userId },
    {
      $set: {
        "recording.status": "recording",
        "recording.startedAt": now,
        "recording.offsetMs": now.getTime() - session.startedAt!.getTime(),
      },
    },
  );
  return { nextIndex: session.recording.chunkCount ?? 0 };
}

/** Stores one MediaRecorder chunk. Chunks are joined in index order when the recording finishes. */
export async function addChunk(ctx: ServerContext, userId: string, id: string, index: number, body: unknown) {
  if (!Buffer.isBuffer(body) || body.length === 0) throw new HttpError(400, "invalid_request", "Empty recording chunk.");
  if (!Number.isInteger(index) || index < 0 || index >= MAX_CHUNKS) throw new HttpError(400, "invalid_request", "Bad chunk index.");
  const session = await loadOwned(userId, id);
  if (session.recording?.status !== "recording") throw new HttpError(409, "not_recording", "The recording isn't running.");
  const claimed = await InterviewSession.findOneAndUpdate(
    { _id: session._id, userId, "recording.status": "recording", "recording.bytes": { $lte: MAX_RECORDING_BYTES - body.length } },
    { $inc: { "recording.bytes": body.length }, $max: { "recording.chunkCount": index + 1 } },
  );
  if (!claimed) throw new HttpError(413, "recording_too_large", "The recording is too large; it stopped here.");
  await ctx.storage.put(chunkKey(id, index), body);
  return { stored: index };
}

export async function finishByRequest(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  await finishRecording(ctx, session);
  return { status: (await InterviewSession.findById(id).lean<InterviewSessionDoc>())!.recording!.status };
}

/**
 * Joins the chunks, remuxes for seeking, stores one file and deletes the
 * chunks. Runs when the person stops sharing or the interview ends.
 */
export async function finishRecording(ctx: ServerContext, session: InterviewSessionDoc): Promise<void> {
  const id = session._id.toString();
  const claimed = await InterviewSession.findOneAndUpdate(
    { _id: id, "recording.status": "recording" },
    { $set: { "recording.status": "processing" } },
  );
  if (!claimed) return;
  const dir = await mkdtemp(path.join(os.tmpdir(), "interviewer-rec-"));
  try {
    const chunks = (await ctx.storage.list(`${prefix(id)}/chunks`)).filter((k) => k.endsWith(".webm"));
    if (chunks.length === 0) {
      await InterviewSession.updateOne({ _id: id }, { $set: { "recording.status": "off" } });
      return;
    }
    const joined = path.join(dir, "joined.webm");
    await writeFile(joined, Buffer.alloc(0));
    for (const key of chunks) {
      const part = path.join(dir, "part.webm");
      await ctx.storage.downloadTo(key, part);
      await appendFile(joined, await readFile(part));
    }
    const output = path.join(dir, "recording.webm");
    const remuxed = await remuxWebm(joined, output);
    await ctx.storage.putFile(finalKey(id), remuxed ? output : joined);
    await ctx.storage.deletePrefix(`${prefix(id)}/chunks`);
    const fallback = claimed.recording?.startedAt ? ctx.now().getTime() - claimed.recording.startedAt.getTime() : null;
    await InterviewSession.updateOne(
      { _id: id },
      { $set: { "recording.status": "ready", "recording.storageKey": finalKey(id), "recording.durationMs": remuxed?.durationMs ?? fallback, "recording.error": null } },
    );
  } catch (error) {
    console.error("[recording] finish failed:", error);
    await InterviewSession.updateOne({ _id: id }, { $set: { "recording.status": "failed", "recording.error": "We couldn't process the recording." } });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** A link the <video> element can load: signed, short-lived. */
export async function recordingLink(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  if (session.recording?.status !== "ready" || !session.recording.storageKey) throw notFound("The recording");
  const expiresAt = Math.floor(ctx.now().getTime() / 1000) + LINK_SECONDS;
  if (ctx.storage.presignedUrl) {
    return { url: await ctx.storage.presignedUrl(session.recording.storageKey, LINK_SECONDS), absolute: true };
  }
  const sig = signMedia(ctx.signingSecret, id, expiresAt);
  return { url: `/media/${id}?exp=${expiresAt}&sig=${sig}`, absolute: false };
}

/** Streams a recording with HTTP range support, so the player can seek. */
export async function streamMedia(ctx: ServerContext, req: Request, res: Response) {
  const id = String(req.params.id);
  const exp = Number(req.query.exp);
  const sig = String(req.query.sig ?? "");
  if (!verifyMedia(ctx.signingSecret, id, exp, sig, Math.floor(ctx.now().getTime() / 1000))) throw new HttpError(403, "bad_link", "This link has expired.");
  const session = await InterviewSession.findById(id).lean<InterviewSessionDoc>();
  const key = session?.recording?.status === "ready" ? session.recording.storageKey : null;
  const size = key ? await ctx.storage.size(key) : null;
  if (!key || size === null) throw notFound("The recording");

  res.setHeader("Content-Type", "video/webm");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
  if (match && (match[1] || match[2])) {
    let start = match[1] ? Number(match[1]) : size - Number(match[2]);
    let end = match[1] && match[2] ? Number(match[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) {
      res.status(416).setHeader("Content-Range", `bytes */${size}`).end();
      return;
    }
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
    res.setHeader("Content-Length", String(end - start + 1));
    ctx.storage.stream(key, { start, end }).pipe(res);
    return;
  }
  res.setHeader("Content-Length", String(size));
  ctx.storage.stream(key).pipe(res);
}

/** Deletes an interview and everything stored for it. */
export async function deleteInterview(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  if (session.status === "in-progress") {
    throw new HttpError(409, "in_progress", "End the interview before deleting it.");
  }
  await ctx.storage.deletePrefix(prefix(id));
  await InterviewEvent.deleteMany({ sessionId: id });
  await InterviewSession.deleteOne({ _id: id, userId });
  await ctx.runner.release(id).catch(() => undefined);
  return { deleted: true };
}

/** Deletes recordings older than the retention period. The interview and report stay. */
export async function sweepOldRecordings(ctx: ServerContext): Promise<number> {
  const cutoff = new Date(ctx.now().getTime() - ctx.retentionDays * 24 * 60 * 60_000);
  const old = await InterviewSession.find({ "recording.status": { $in: ["ready", "failed"] }, endedAt: { $lte: cutoff } })
    .limit(100)
    .lean<InterviewSessionDoc[]>();
  for (const session of old) {
    await ctx.storage.deletePrefix(prefix(session._id.toString()));
    await InterviewSession.updateOne({ _id: session._id }, { $set: { "recording.status": "deleted", "recording.storageKey": null } });
  }
  return old.length;
}
