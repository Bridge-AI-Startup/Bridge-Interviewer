import { isValidObjectId } from "mongoose";
import {
  checkSessionOptions,
  CreateSessionRequest,
  getMode,
  type SessionDto,
} from "@interviewer/shared";
import { HttpError, notFound } from "../errors";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";

const LIST_LIMIT = 50;

function toDto(doc: InterviewSessionDoc): SessionDto {
  return {
    id: doc._id.toString(),
    mode: doc.mode,
    difficulty: doc.difficulty,
    language: doc.language ?? null,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function createSession(userId: string, body: unknown): Promise<SessionDto> {
  const request = CreateSessionRequest.parse(body);
  const mode = getMode(request.mode);
  if (mode.status !== "live") {
    throw new HttpError(422, "mode_not_available", `${mode.name} interviews are not available yet.`);
  }
  const problem = checkSessionOptions(mode, request);
  if (problem) throw new HttpError(400, "invalid_request", problem);

  const doc = await InterviewSession.create({
    userId,
    mode: request.mode,
    difficulty: request.difficulty,
    language: request.language,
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

/** Someone else's session gets the same 404 as a missing one. */
export async function getSession(userId: string, id: string): Promise<SessionDto> {
  if (!isValidObjectId(id)) throw notFound("That interview");
  const doc = await InterviewSession.findOne({ _id: id, userId }).lean<InterviewSessionDoc>();
  if (!doc) throw notFound("That interview");
  return toDto(doc);
}
