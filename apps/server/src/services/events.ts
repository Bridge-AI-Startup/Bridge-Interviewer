import type { EventDto, EventType } from "@interviewer/shared";
import { InterviewEvent, type InterviewEventDoc } from "../models/interviewEvent";

interface SessionRef {
  _id: { toString(): string };
  userId: string;
  startedAt?: Date | null;
}

/** Milliseconds since the interview started, never negative. */
export function elapsedMs(session: SessionRef, now: Date): number {
  return session.startedAt ? Math.max(0, now.getTime() - session.startedAt.getTime()) : 0;
}

export async function appendEvent(
  session: SessionRef,
  type: EventType,
  data: Record<string, unknown>,
  now: Date,
  t = elapsedMs(session, now),
): Promise<EventDto> {
  const doc = await InterviewEvent.create({ sessionId: session._id.toString(), userId: session.userId, t, type, data, createdAt: now });
  return { id: doc._id.toString(), t, type, data };
}

export const toEventDto = (doc: InterviewEventDoc): EventDto => ({
  id: doc._id.toString(),
  t: doc.t,
  type: doc.type,
  data: doc.data as Record<string, unknown>,
});

export async function listEvents(sessionId: string, types?: EventType[]): Promise<EventDto[]> {
  const filter = types ? { sessionId, type: { $in: types } } : { sessionId };
  const docs = await InterviewEvent.find(filter).sort({ t: 1, _id: 1 }).lean<InterviewEventDoc[]>();
  return docs.map(toEventDto);
}
