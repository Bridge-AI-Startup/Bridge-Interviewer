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

/** Feedback on one part of the problem alone. */
export const PartReport = z.object({
  /** 0 for the problem itself, 1 for its first follow-up. */
  index: z.number(),
  title: z.string(),
  summary: z.string(),
  scores: z.array(ScoreEntry),
});
export type PartReport = z.infer<typeof PartReport>;

export const Report = z.object({
  summary: z.string(),
  scores: z.array(ScoreEntry),
  practiceNext: z.array(z.object({ title: z.string(), why: z.string() })),
  model: z.string(),
  /** One per part reached. Missing for a single part, and in reports written before Dec 26, 2026. */
  parts: z.array(PartReport).optional(),
});
export type Report = z.infer<typeof Report>;

export const REPORT_STATUSES = ["not-started", "generating", "ready", "failed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
