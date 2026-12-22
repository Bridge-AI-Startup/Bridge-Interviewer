import type { BoardDto } from "./board";
import type { SessionStatus } from "./session";

export type Channel = "voice" | "text";

/**
 * Who does the thinking in a voice interview.
 * - agent: the ElevenLabs agent thinks with its own model and reads our record.
 * - server: ElevenLabs only listens and speaks; our server writes every reply.
 * Null is the original design: an agent plus a director on the server.
 */
export const ENGINES = ["agent", "server"] as const;
export type Engine = (typeof ENGINES)[number];

export type MoveKind = "say" | "hint" | "phase" | "time";

/** Something the interviewer should say next, prepared by the server. */
export interface Move {
  id: string;
  kind: MoveKind;
  say: string;
  /** For phase moves: the phase that starts once this is delivered. */
  phase: string | null;
  hintLevel: number | null;
  /** Urgent moves may interrupt; others wait for a quiet moment. */
  urgent: boolean;
}

export interface LiveState {
  status: SessionStatus;
  phase: string | null;
  /** The part the candidate is on. When it grows, the browser reloads the problem. */
  partIndex: number;
  /** What the interviewer has on the board now. */
  board: Pick<BoardDto, "shown" | "version">;
  deadlineAt: string | null;
  serverNow: string;
  pendingMove: Move | null;
  hintsUsed: number;
  maxHints: number;
  /** Lines in the transcript; text mode refetches it when this grows. */
  transcriptCount: number;
}

export const MAX_HINTS = 3;

/** What the interviewer gets back when it asks to move to the next part. */
export interface NextPartResult {
  advanced: boolean;
  /** For the interviewer: the new part to introduce, or why it can't move on yet. */
  text: string;
}

export interface HintResult {
  level: number | null;
  /** The hint text, or why there is none. For the interviewer to paraphrase. */
  text: string;
  remaining: number;
}
