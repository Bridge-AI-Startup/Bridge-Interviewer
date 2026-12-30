import type { Channel, Difficulty, EndReason, Engine, Language, ModeId, RecordingStatus, ReportStatus, SessionStatus } from "@interviewer/shared";
import { defineTable } from "../db/store";

/** What the interviewer is waiting to say next. */
export interface PendingMove {
  id: string;
  kind: string;
  say: string;
  phase?: string | null;
  hintLevel?: number | null;
  urgent?: boolean;
  createdAt: Date;
  reason?: string;
}

/** What happened in one part the candidate reached (0 is the problem itself). */
export interface PartState {
  startedAt: Date | null;
  /** When this part's hidden tests first all passed. */
  passedAt: Date | null;
  /** The interviewer has been told this part passed. */
  announced: boolean;
  /** What the interviewer has finished discussing: open, partial, covered or incomplete (left so by the candidate). */
  sections: { testing: string; complexity: string };
  hintsUsed: number;
  /** The run that passed it, or the final run if it never passed. */
  run: unknown;
}

export interface InterviewSessionDoc {
  _id: string;
  /** The owner's user id. Every query must filter on it. */
  userId: string;
  mode: ModeId;
  difficulty: Difficulty;
  language: Language | null;
  status: SessionStatus;
  problemId: string | null;
  /** The problem the person asked for when creating the interview, if any. Used once, at the start. */
  wantedProblemId: string | null;
  channel: Channel | null;
  /** Voice design: see Engine in the shared package. Null is the original. */
  engine: Engine | null;
  phase: string | null;
  partIndex: number;
  parts: PartState[];
  startedAt: Date | null;
  deadlineAt: Date | null;
  endedAt: Date | null;
  endReason: EndReason | null;
  latestCode: string | null;
  latestRun: unknown;
  /** When latestCode last changed, and when it was last written to the evidence log. */
  codeChangedAt: Date | null;
  snapshotAt: Date | null;
  snapshotDue: boolean;
  runCount: number;
  runLockedUntil: Date | null;
  voiceTokens: number;
  /** Interviewer replies asked for so far, to cap what one interview can cost. */
  replyCount: number;
  hintsUsed: number;
  /** The panel beside the code: the interviewer's latest example and the candidate's notes. */
  board: { shown: string; shownAt: Date | null; version: number; notes: string };
  director: {
    pendingMove: PendingMove | null;
    lastRunAt: Date | null;
    lastActivityAt: Date | null;
    phaseStartedAt: Date | null;
    warningsSent: number[];
    history: { at: Date; kind: string; say: string; outcome: string }[];
  };
  recording: {
    consent: boolean;
    status: RecordingStatus;
    chunkCount: number;
    bytes: number;
    startedAt: Date | null;
    offsetMs: number | null;
    durationMs: number | null;
    storageKey: string | null;
    error: string | null;
  };
  report: { status: ReportStatus; data: unknown; error: string | null; startedAt: Date | null };
  createdAt: Date;
  updatedAt: Date;
}

const newPart = (): PartState => ({ startedAt: null, passedAt: null, announced: false, sections: { testing: "open", complexity: "open" }, hintsUsed: 0, run: null });

/** A part never goes in half-made: later updates reach inside it by path. */
const fullPart = (part: unknown): unknown => {
  const given = (part ?? {}) as Partial<PartState>;
  return { ...newPart(), ...given, sections: { ...newPart().sections, ...(given.sections ?? {}) } };
};

// JSON has no dates: they are saved as text and turned back here.
const date = (value: unknown): Date | null => (value == null ? null : new Date(value as string));

function revive(doc: InterviewSessionDoc): InterviewSessionDoc {
  for (const part of doc.parts ?? []) {
    part.startedAt = date(part.startedAt);
    part.passedAt = date(part.passedAt);
  }
  if (doc.board) doc.board.shownAt = date(doc.board.shownAt);
  if (doc.director) {
    doc.director.lastRunAt = date(doc.director.lastRunAt);
    doc.director.lastActivityAt = date(doc.director.lastActivityAt);
    doc.director.phaseStartedAt = date(doc.director.phaseStartedAt);
    if (doc.director.pendingMove) doc.director.pendingMove.createdAt = date(doc.director.pendingMove.createdAt)!;
    for (const entry of doc.director.history ?? []) entry.at = date(entry.at)!;
  }
  if (doc.recording) doc.recording.startedAt = date(doc.recording.startedAt);
  if (doc.report) doc.report.startedAt = date(doc.report.startedAt);
  return doc;
}

const defaults = () => ({
  parts: [],
  board: { shown: "", shownAt: null, version: 0, notes: "" },
  director: { pendingMove: null, lastRunAt: null, lastActivityAt: null, phaseStartedAt: null, warningsSent: [], history: [] },
  recording: { consent: false, status: "off", chunkCount: 0, bytes: 0, startedAt: null, offsetMs: null, durationMs: null, storageKey: null, error: null },
  report: { status: "not-started", data: null, error: null, startedAt: null },
});

/** An interview that exists only in memory, for scripts that try something without saving it. */
export const unsavedInterview = (fields: Partial<InterviewSessionDoc>): InterviewSessionDoc =>
  ({ _id: "unsaved", status: "created", partIndex: 0, hintsUsed: 0, runCount: 0, replyCount: 0, voiceTokens: 0, snapshotDue: false, createdAt: new Date(), ...defaults(), ...fields }) as InterviewSessionDoc;

export const InterviewSession = defineTable<InterviewSessionDoc>({
  table: "interviews",
  touch: true,
  fields: {
    _id: { column: "id", kind: "uuid" },
    userId: { column: "user_id", kind: "text" },
    mode: { column: "mode", kind: "text" },
    difficulty: { column: "difficulty", kind: "text" },
    language: { column: "language", kind: "text" },
    status: { column: "status", kind: "text" },
    problemId: { column: "problem_id", kind: "text" },
    wantedProblemId: { column: "wanted_problem_id", kind: "text" },
    channel: { column: "channel", kind: "text" },
    engine: { column: "engine", kind: "text" },
    phase: { column: "phase", kind: "text" },
    partIndex: { column: "part_index", kind: "int" },
    parts: { column: "parts", kind: "json" },
    startedAt: { column: "started_at", kind: "date" },
    deadlineAt: { column: "deadline_at", kind: "date" },
    endedAt: { column: "ended_at", kind: "date" },
    endReason: { column: "end_reason", kind: "text" },
    latestCode: { column: "latest_code", kind: "text" },
    latestRun: { column: "latest_run", kind: "json" },
    codeChangedAt: { column: "code_changed_at", kind: "date" },
    snapshotAt: { column: "snapshot_at", kind: "date" },
    snapshotDue: { column: "snapshot_due", kind: "bool" },
    runCount: { column: "run_count", kind: "int" },
    runLockedUntil: { column: "run_locked_until", kind: "date" },
    voiceTokens: { column: "voice_tokens", kind: "int" },
    replyCount: { column: "reply_count", kind: "int" },
    hintsUsed: { column: "hints_used", kind: "int" },
    board: { column: "board", kind: "json" },
    director: { column: "director", kind: "json" },
    recording: { column: "recording", kind: "json" },
    report: { column: "report", kind: "json" },
    createdAt: { column: "created_at", kind: "date" },
    updatedAt: { column: "updated_at", kind: "date" },
  },
  defaults,
  prepare: (field, path, value) => {
    if (field !== "parts") return value;
    if (path.length === 0) return Array.isArray(value) ? value.map(fullPart) : fullPart(value);
    return path.length === 1 ? fullPart(value) : value;
  },
  revive,
});
