import { z } from "zod";

export const Citation = z.object({
  eventId: z.string(),
  t: z.number(),
  quote: z.string(),
});
export type Citation = z.infer<typeof Citation>;

export const ScoreEntry = z.object({
  rubricId: z.string(),
  /** 1 to 5, or null when there was not enough evidence. */
  score: z.number().int().min(1).max(5).nullable(),
  summary: z.string(),
  citations: z.array(Citation),
});
export type ScoreEntry = z.infer<typeof ScoreEntry>;

export const Report = z.object({
  summary: z.string(),
  scores: z.array(ScoreEntry),
  practiceNext: z.array(z.object({ title: z.string(), why: z.string() })),
  model: z.string(),
});
export type Report = z.infer<typeof Report>;

export const REPORT_STATUSES = ["not-started", "generating", "ready", "failed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
