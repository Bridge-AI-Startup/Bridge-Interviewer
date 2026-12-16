import type { SessionStatus } from "./session";

export type Channel = "voice" | "text";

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
  deadlineAt: string | null;
  serverNow: string;
  pendingMove: Move | null;
  hintsUsed: number;
  maxHints: number;
}
