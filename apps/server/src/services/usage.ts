import type { Limits } from "../context";
import { HttpError } from "../errors";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { query } from "../db/pool";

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
  const full = await query(`select 1 from usage where key = $1 and count >= $2`, [keyFor(userId, now), limits.interviewsPerDay]);
  if (full.rowCount) throw limitReached(limits.interviewsPerDay, now);
}

/** Uses one of today's interviews. The conditional update can't pass the limit, however many starts arrive at once. */
export async function reserveInterview(limits: Limits, userId: string, now: Date): Promise<void> {
  // One statement: makes today's counter, or adds to it only while it is under the limit. No row back means it is full.
  const taken = await query(
    `insert into usage (key, count, created_at) values ($1, 1, $3)
     on conflict (key) do update set count = usage.count + 1 where usage.count < $2
     returning count`,
    [keyFor(userId, now), limits.interviewsPerDay, now],
  );
  if (!taken.rowCount) throw limitReached(limits.interviewsPerDay, now);
  // Counters are only read on their own day. Clear old ones now and then.
  // Measured from the same clock that dated them, not the database's.
  if (Math.random() < 0.02) await query(`delete from usage where created_at < $1::timestamptz - interval '7 days'`, [now]);
}

/** Gives back an interview that never started. `now` is when it was reserved. */
export async function releaseInterview(userId: string, now: Date): Promise<void> {
  await query(`update usage set count = count - 1 where key = $1 and count > 0`, [keyFor(userId, now)]);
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
