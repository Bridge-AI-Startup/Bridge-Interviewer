export const EVENT_TYPES = [
  "transcript",
  "code-snapshot",
  "test-run",
  "hint",
  "phase-change",
  "note",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export type Speaker = "candidate" | "interviewer";

export interface TranscriptLine {
  /** Milliseconds from the start of the interview. */
  t: number;
  speaker: Speaker;
  text: string;
}

export interface EventDto {
  id: string;
  t: number;
  type: EventType;
  data: Record<string, unknown>;
}
