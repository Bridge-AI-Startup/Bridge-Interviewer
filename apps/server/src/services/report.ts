import type { EventDto } from "@interviewer/shared";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import { finalizeReport, packEvidence, reportPrompt, ReportDraft } from "../interviewer/report";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { listEvents } from "./events";
import { loadOwned, toDto } from "./sessions";

const STUCK_MS = 10 * 60_000;

/** Writes the report once the interview has ended. Safe to call twice: only one run claims it. */
export async function generateReport(ctx: ServerContext, sessionId: string): Promise<void> {
  const now = ctx.now();
  const claimed = await InterviewSession.findOneAndUpdate(
    { _id: sessionId, status: "completed", "report.status": { $in: ["not-started", "failed"] } },
    { $set: { "report.status": "generating", "report.error": null, "report.startedAt": now } },
    { returnDocument: "after", lean: true },
  );
  if (!claimed) return;
  const session = claimed as unknown as InterviewSessionDoc;
  try {
    const events = await listEvents(sessionId);
    const finalRun = [...events].reverse().find((e) => e.type === "test-run" && e.data.kind === "final") ?? null;
    const { lines, packed } = packEvidence(events);
    const spoke = events.filter((e) => e.type === "transcript" && e.data.speaker === "candidate").length;
    const coded = events.some((e) => e.type === "code-snapshot");

    let draft: ReportDraft | null = null;
    let model = "none";
    let summary: string | null = null;
    if (spoke < 2 && !coded) {
      summary = "This interview was too short to give feedback on. Next time, try to talk through your thinking and write some code.";
    } else if (!ctx.llm) {
      summary = "Detailed feedback needs an AI model, which isn't set up on this server. Your test results are below.";
    } else {
      const { system, prompt } = reportPrompt(session, lines);
      draft = await ctx.llm.json({ role: "report", system, prompt, schema: ReportDraft, name: "interview_report", maxTokens: 16_000 });
      model = ctx.llm.model("report");
    }
    const report = finalizeReport(session, draft, packed, finalRun as EventDto | null, model);
    if (summary) report.summary = summary;
    await InterviewSession.updateOne({ _id: sessionId }, { $set: { "report.status": "ready", "report.data": report } });
  } catch (error) {
    console.error("[report] failed:", error);
    await InterviewSession.updateOne(
      { _id: sessionId },
      { $set: { "report.status": "failed", "report.error": "We couldn't write the report. Try again in a minute." } },
    );
  }
}

export async function retryReport(ctx: ServerContext, userId: string, id: string) {
  const session = await loadOwned(userId, id);
  if (session.status !== "completed") throw new HttpError(409, "not_completed", "The interview hasn't ended yet.");
  if (session.report?.status !== "failed") throw new HttpError(409, "report_not_failed", "The report isn't in a failed state.");
  const job = generateReport(ctx, id);
  if (ctx.waitForBackground) await job;
  return toDto(await loadOwned(userId, id));
}

/** A report stuck in "generating" (the server restarted mid-way) is marked failed so it can be retried. */
export async function sweepStuckReports(ctx: ServerContext): Promise<number> {
  const result = await InterviewSession.updateMany(
    { "report.status": "generating", "report.startedAt": { $lte: new Date(ctx.now().getTime() - STUCK_MS) } },
    { $set: { "report.status": "failed", "report.error": "The report took too long. Try again." } },
  );
  return result.modifiedCount;
}
