import type { Limits } from "../context";
import { HttpError } from "../errors";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { Usage } from "../models/usage";

/** Replies one interview may ask the model for. A full 40-minute interview uses well under half. */
export const MAX_REPLIES_PER_INTERVIEW = 300;

const DAY_MS = 24 * 60 * 60_000;
const keyFor = (userId: string, now: Date) => `${userId}:${now.toISOString().slice(0, 10)}`;

function limitReached(limit: number, now: Date): HttpError {
  const hours = Math.ceil((DAY_MS - (now.getTime() % DAY_MS)) / (60 * 60_000));
  return new HttpError(
    429,
    "interview_limit_reached",
    `You've used your ${limit} interview${limit === 1 ? "" : "s"} for today. You can start another in about ${hours} hour${hours === 1 ? "" : "s"}.`,
  );
}

/** Refuses when the person has none left today, without using one. */
export async function requireInterviewLeft(limits: Limits, userId: string, now: Date): Promise<void> {
  if (await Usage.exists({ key: keyFor(userId, now), count: { $gte: limits.interviewsPerDay } })) throw limitReached(limits.interviewsPerDay, now);
}

/** Uses one of today's interviews. The conditional update can't pass the limit, however many starts arrive at once. */
export async function reserveInterview(limits: Limits, userId: string, now: Date): Promise<void> {
  const under = { key: keyFor(userId, now), count: { $lt: limits.interviewsPerDay } };
  try {
    await Usage.updateOne(under, { $inc: { count: 1 } }, { upsert: true });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    // The counter exists: either it is full, or another request created it a moment ago.
    const { modifiedCount } = await Usage.updateOne(under, { $inc: { count: 1 } });
    if (modifiedCount === 0) throw limitReached(limits.interviewsPerDay, now);
  }
}

/** Gives back an interview that never started. `now` is when it was reserved. */
export async function releaseInterview(userId: string, now: Date): Promise<void> {
  await Usage.updateOne({ key: keyFor(userId, now), count: { $gt: 0 } }, { $inc: { count: -1 } });
}

/** Counts one interviewer reply. False when this interview has had all of them. */
export async function countReply(session: InterviewSessionDoc): Promise<boolean> {
  const { modifiedCount } = await InterviewSession.updateOne(
    { _id: session._id, replyCount: { $not: { $gte: MAX_REPLIES_PER_INTERVIEW } } },
    { $inc: { replyCount: 1 } },
  );
  return modifiedCount === 1;
}

export const replyLimitReached = () =>
  new HttpError(429, "reply_limit_reached", "You've reached the message limit for this interview. End it to get your feedback.");
