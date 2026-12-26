import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { InterviewEvent } from "../src/models/interviewEvent";
import { InterviewSession } from "../src/models/interviewSession";
import { sweepOldRecordings } from "../src/services/recording";
import { as, clock, coding, makeApp, makeContext, TEST_STORAGE, useTestDatabase } from "./helpers";

useTestDatabase();

let video: Buffer;
beforeAll(() => {
  const out = path.join(process.env.TMPDIR ?? "/tmp", `interviewer-test-${process.pid}.webm`);
  execFileSync(ffmpegInstaller.path, ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=duration=3:size=160x120:rate=10", "-c:v", "libvpx", "-b:v", "100k", "-f", "webm", "-y", out]);
  video = readFileSync(out);
});

const ctx = makeContext({ waitForBackground: true, recordingEnabled: true });
const app = makeApp(ctx);

async function begin(recording: boolean, uid = "alice") {
  const id = (await request(app).post("/api/sessions").set(as(uid)).send(coding)).body.session.id as string;
  await request(app).post(`/api/sessions/${id}/start`).set(as(uid)).send({ channel: "text", recording });
  return id;
}

async function upload(id: string, parts: number) {
  const size = Math.ceil(video.length / parts);
  for (let i = 0; i < parts; i++) {
    const res = await request(app)
      .post(`/api/sessions/${id}/recording/chunks/${i}`)
      .set({ ...as("alice"), "Content-Type": "application/octet-stream" })
      .send(video.subarray(i * size, (i + 1) * size));
    expect(res.status).toBe(200);
  }
}

describe("recording", () => {
  it("needs consent from the start screen", async () => {
    const id = await begin(false);
    expect((await request(app).post(`/api/sessions/${id}/recording/start`).set(as("alice")).send({})).status).toBe(403);
  });

  it("can't be turned on by a request while the server has it off", async () => {
    const off = makeApp(makeContext());
    const id = (await request(off).post("/api/sessions").set(as("alice")).send(coding)).body.session.id;
    const started = await request(off).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "text", recording: true });
    expect(started.body.session.recording.consent).toBe(false);
    expect((await request(off).post(`/api/sessions/${id}/recording/start`).set(as("alice")).send({})).status).toBe(403);
  });

  it("joins chunks into one seekable file when the interview ends", async () => {
    const id = await begin(true);
    clock.advance(30_000);
    expect((await request(app).post(`/api/sessions/${id}/recording/start`).set(as("alice")).send({})).body.nextIndex).toBe(0);
    await upload(id, 3);
    clock.advance(5 * 60_000);
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});

    const session = (await request(app).get(`/api/sessions/${id}`).set(as("alice"))).body.session;
    expect(session.recording.status).toBe("ready");
    expect(session.recording.offsetMs).toBe(30_000);
    expect(session.recording.durationMs).toBeGreaterThan(2500);
    expect(session.recording.durationMs).toBeLessThan(3500);
    expect(session.report.status).toBe("ready");

    const link = (await request(app).get(`/api/sessions/${id}/recording/link`).set(as("alice"))).body;
    expect((await request(app).get(`/api/sessions/${id}/recording/link`).set(as("bob"))).status).toBe(404);
    const full = await request(app).get(`/api${link.url}`).buffer(true);
    expect(full.status).toBe(200);
    expect(full.headers["content-type"]).toBe("video/webm");
    const ranged = await request(app).get(`/api${link.url}`).set({ Range: "bytes=0-99" });
    expect(ranged.status).toBe(206);
    expect(ranged.headers["content-range"]).toMatch(/^bytes 0-99\/\d+$/);

    const forged = link.url.replace(/sig=[^&]+/, "sig=forged");
    expect((await request(app).get(`/api${forged}`)).status).toBe(403);
    clock.advance(2 * 60 * 60_000);
    expect((await request(app).get(`/api${link.url}`)).status).toBe(403);
  });

  it("deletes recordings after the retention period, keeping the report", async () => {
    const id = await begin(true);
    await request(app).post(`/api/sessions/${id}/recording/start`).set(as("alice")).send({});
    await upload(id, 1);
    await request(app).post(`/api/sessions/${id}/recording/finish`).set(as("alice")).send({});
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    clock.advance(29 * 24 * 60 * 60_000);
    expect(await sweepOldRecordings(ctx)).toBe(0);
    clock.advance(2 * 24 * 60 * 60_000);
    expect(await sweepOldRecordings(ctx)).toBe(1);
    const session = await InterviewSession.findById(id);
    expect(session!.recording!.status).toBe("deleted");
    expect(await ctx.storage.list(`recordings/${id}`)).toEqual([]);
    expect(session!.report!.status).toBe("ready");
  });
});

describe("deleting an interview", () => {
  it("removes the interview, its evidence and its files", async () => {
    const id = await begin(true);
    await request(app).post(`/api/sessions/${id}/recording/start`).set(as("alice")).send({});
    await upload(id, 2);
    expect((await request(app).delete(`/api/sessions/${id}`).set(as("alice"))).status).toBe(409);
    await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({});
    expect((await request(app).delete(`/api/sessions/${id}`).set(as("bob"))).status).toBe(404);
    expect((await request(app).delete(`/api/sessions/${id}`).set(as("alice"))).status).toBe(200);
    expect(await InterviewSession.countDocuments({ _id: id })).toBe(0);
    expect(await InterviewEvent.countDocuments({ sessionId: id })).toBe(0);
    expect(await ctx.storage.list(`recordings/${id}`)).toEqual([]);
    expect(TEST_STORAGE).toContain("interviewer-test-storage");
  });
});
