import {
  checkSessionOptions,
  CreateSessionRequest,
  getMode,
  type Report,
  type SessionDto,
  type TestRunResult,
} from "@interviewer/shared";
import type { ServerContext } from "../context";
import { isValidId } from "../db/store";
import { HttpError, notFound } from "../errors";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { getProblem, languagesOf, listedProblems, toPublicProblem } from "../problems";
import { requireInterviewLeft } from "./usage";

// shortcut: the problem list works out what is solved from these, so past 500 interviews old ones stop counting.
const LIST_LIMIT = 500;

export function toDto(doc: InterviewSessionDoc): SessionDto {
  const problem = doc.problemId ? getProblem(doc.problemId) : null;
  return {
    id: doc._id.toString(),
    mode: doc.mode,
    difficulty: doc.difficulty,
    language: doc.language ?? null,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    problem: problem && doc.language ? toPublicProblem(problem, doc.language, doc.partIndex ?? 0) : null,
    problemTitle: problem?.title ?? null,
    channel: doc.channel ?? null,
    engine: doc.engine ?? null,
    phase: doc.phase ?? null,
    partIndex: doc.partIndex ?? 0,
    parts: Array.from({ length: (doc.partIndex ?? 0) + 1 }, (_, i) => ({ passed: Boolean(doc.parts?.[i]?.passedAt) })),
    startedAt: doc.startedAt?.toISOString() ?? null,
    endedAt: doc.endedAt?.toISOString() ?? null,
    deadlineAt: doc.deadlineAt?.toISOString() ?? null,
    endReason: doc.endReason ?? null,
    latestCode: doc.latestCode ?? null,
    latestRun: (doc.latestRun as TestRunResult | null) ?? null,
    hintsUsed: doc.hintsUsed ?? 0,
    board: { shown: doc.board?.shown ?? "", version: doc.board?.version ?? 0, notes: doc.board?.notes ?? "" },
    recording: {
      consent: doc.recording?.consent ?? false,
      status: doc.recording?.status ?? "off",
      offsetMs: doc.recording?.offsetMs ?? null,
      durationMs: doc.recording?.durationMs ?? null,
    },
    report: {
      status: doc.report?.status ?? "not-started",
      data: (doc.report?.data as Report | null) ?? null,
      error: doc.report?.error ?? null,
    },
  };
}

export async function createSession(ctx: ServerContext, userId: string, body: unknown): Promise<SessionDto> {
  const request = CreateSessionRequest.parse(body);
  const mode = getMode(request.mode);
  if (mode.status !== "live") {
    throw new HttpError(422, "mode_not_available", `${mode.name} interviews are not available yet.`);
  }
  const problem = checkSessionOptions(mode, request);
  if (problem) throw new HttpError(400, "invalid_request", problem);

  const wanted = request.problemId ? listedProblems().find((p) => p.id === request.problemId) : null;
  if (request.problemId && (!wanted || request.mode !== "coding")) {
    throw new HttpError(400, "invalid_request", "That problem doesn't exist.");
  }

  if (wanted ? !languagesOf(wanted).includes(request.language!) : request.language === "sql") {
    throw new HttpError(400, "invalid_request", wanted ? `${wanted.title} can't be solved in that language.` : "Choose a SQL problem from the list.");
  }

  // Starting is what uses an interview; this only saves someone from setting one up for nothing.
  await requireInterviewLeft(ctx.limits, userId, ctx.now());
  const doc = await InterviewSession.create({
    userId,
    mode: request.mode,
    // a chosen problem brings its own difficulty
    difficulty: wanted?.difficulty ?? request.difficulty,
    language: request.language,
    wantedProblemId: wanted?.id ?? null,
  });
  return toDto(doc.toObject());
}

export async function listSessions(userId: string): Promise<SessionDto[]> {
  const docs = await InterviewSession.find({ userId })
    .sort({ createdAt: -1 })
    .limit(LIST_LIMIT)
    .lean<InterviewSessionDoc[]>();
  return docs.map(toDto);
}

/** Loads a session the person owns. Someone else's gets the same 404 as a missing one. */
export async function loadOwned(userId: string, id: string): Promise<InterviewSessionDoc> {
  if (!isValidId(id)) throw notFound("That interview");
  const doc = await InterviewSession.findOne({ _id: id, userId }).lean<InterviewSessionDoc>();
  if (!doc) throw notFound("That interview");
  return doc;
}

export async function getSession(userId: string, id: string): Promise<SessionDto> {
  return toDto(await loadOwned(userId, id));
}
