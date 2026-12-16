import type { UsageDto } from "@interviewer/shared";
import type { Limits } from "../context";
import { HttpError } from "../errors";
import { DailyUsage, UserUsage } from "../models/usage";

const isDuplicateKey = (error: unknown) => (error as { code?: number })?.code === 11000;

export const utcDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Increments a counter only while it is under the limit. The upsert inserts
 * the first use; when the counter is already at the limit the filter misses,
 * the upsert collides with the existing document, and we report "full".
 */
async function incrementBelow(
  modelName: "user" | "day",
  key: string,
  limit: number,
): Promise<boolean> {
  try {
    if (modelName === "user") {
      await UserUsage.findOneAndUpdate({ userId: key, used: { $lt: limit } }, { $inc: { used: 1 } }, { upsert: true });
    } else {
      await DailyUsage.findOneAndUpdate({ day: key, count: { $lt: limit } }, { $inc: { count: 1 } }, { upsert: true });
    }
    return true;
  } catch (error) {
    if (isDuplicateKey(error)) return false;
    throw error;
  }
}

export function isUnlimited(limits: Limits, userId: string) {
  return limits.unlimitedUserIds.includes(userId);
}

/** Reserves one interview for this person and today. Throws 429 when either is full. */
export async function reserveInterview(limits: Limits, userId: string, now: Date): Promise<{ day: string }> {
  const day = utcDay(now);
  const unlimited = isUnlimited(limits, userId);
  if (!unlimited && !(await incrementBelow("user", userId, limits.interviewsPerUser))) {
    throw new HttpError(
      429,
      "interview_limit_reached",
      `You've used all ${limits.interviewsPerUser} free practice interviews in the beta.`,
    );
  }
  if (!(await incrementBelow("day", day, limits.dailyInterviewLimit))) {
    if (!unlimited) await UserUsage.updateOne({ userId, used: { $gt: 0 } }, { $inc: { used: -1 } });
    throw new HttpError(
      429,
      "daily_limit_reached",
      "We've hit today's limit for the free beta. Please try again tomorrow.",
    );
  }
  return { day };
}

export async function refundInterview(limits: Limits, userId: string, day: string | null): Promise<void> {
  if (!isUnlimited(limits, userId)) await UserUsage.updateOne({ userId, used: { $gt: 0 } }, { $inc: { used: -1 } });
  if (day) await DailyUsage.updateOne({ day, count: { $gt: 0 } }, { $inc: { count: -1 } });
}

export async function getUsage(limits: Limits, userId: string, voiceAvailable: boolean): Promise<UsageDto> {
  const usage = await UserUsage.findOne({ userId }).lean();
  return {
    interviewsUsed: usage?.used ?? 0,
    interviewsLimit: isUnlimited(limits, userId) ? 1_000_000 : limits.interviewsPerUser,
    minutesPerInterview: limits.interviewMinutes,
    voiceAvailable,
  };
}
