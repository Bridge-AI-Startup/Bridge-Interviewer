/**
 * Re-muxes concatenated MediaRecorder chunks so the file has a duration and
 * seek points, which the replay needs to jump to cited moments. Ported from
 * old Bridge (server/src/services/capture/playbackRemux.ts): a recording made
 * of several MediaRecorder sessions (after a reload) has several EBML headers,
 * so it is split and joined with ffmpeg's concat demuxer. No re-encoding.
 */
import { execFile } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";

const run = promisify(execFile);
const FFMPEG = ffmpegInstaller.path;
const EBML_MAGIC = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

export async function findEbmlHeaderOffsets(filePath: string): Promise<number[]> {
  const offsets: number[] = [];
  let carry: Buffer = Buffer.alloc(0);
  let base = 0;
  for await (const chunk of createReadStream(filePath, { highWaterMark: 8 * 1024 * 1024 })) {
    const buf: Buffer = carry.length ? Buffer.concat([carry, chunk as Buffer]) : (chunk as Buffer);
    for (let i = buf.indexOf(EBML_MAGIC); i !== -1; i = buf.indexOf(EBML_MAGIC, i + 1)) {
      const offset = base - carry.length + i;
      if (offsets[offsets.length - 1] !== offset) offsets.push(offset);
    }
    carry = buf.subarray(Math.max(0, buf.length - (EBML_MAGIC.length - 1)));
    base += (chunk as Buffer).length;
  }
  return offsets;
}

function parseDurationMs(log: string): number | null {
  const all = [...log.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
  const last = all[all.length - 1];
  if (!last) return null;
  return Math.round((Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3])) * 1000);
}

/** Returns the playable duration, or null if ffmpeg failed. */
export async function remuxWebm(inputPath: string, outputPath: string): Promise<{ durationMs: number | null } | null> {
  try {
    const offsets = await findEbmlHeaderOffsets(inputPath);
    let log: string;
    if (offsets.length <= 1) {
      ({ stderr: log } = await run(FFMPEG, ["-hide_banner", "-f", "webm", "-i", inputPath, "-c", "copy", "-y", outputPath], { maxBuffer: 10 * 1024 * 1024 }));
    } else {
      const dir = await mkdtemp(path.join(os.tmpdir(), "interviewer-segs-"));
      try {
        const { size } = await stat(inputPath);
        const list: string[] = [];
        for (let i = 0; i < offsets.length; i++) {
          const start = offsets[i]!;
          const end = offsets[i + 1] ?? size;
          if (end <= start) continue;
          const seg = path.join(dir, `seg${i}.webm`);
          await pipeline(createReadStream(inputPath, { start, end: end - 1 }), createWriteStream(seg));
          list.push(`file '${seg}'`);
        }
        const listPath = path.join(dir, "list.txt");
        await writeFile(listPath, list.join("\n") + "\n");
        ({ stderr: log } = await run(FFMPEG, ["-hide_banner", "-f", "concat", "-safe", "0", "-i", listPath, "-c", "copy", "-y", outputPath], { maxBuffer: 10 * 1024 * 1024 }));
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }
    return { durationMs: parseDurationMs(log) };
  } catch (error) {
    console.warn("[remux] ffmpeg failed:", (error as Error).message.slice(0, 500));
    return null;
  }
}
