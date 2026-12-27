export const EVENT_TYPES = [
  "transcript",
  "code-snapshot",
  "test-run",
  "hint",
  "phase-change",
  "part-change",
  "section",
  "board",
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

export type TranscriptEntry = TranscriptLine & { id: string };

export interface EventDto {
  id: string;
  t: number;
  type: EventType;
  data: Record<string, unknown>;
}

/** Notes from the interview system to the voice agent start with this and are never shown or stored. */
export const SYSTEM_NOTE_PREFIX = "[interviewer note]";
export const MAX_TRANSCRIPT_LINE = 2000;
