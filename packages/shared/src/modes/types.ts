/**
 * An interview mode describes everything the engine needs to run one kind of
 * interview. The engine itself must stay mode-agnostic: anything specific to
 * coding, behavioral or system design belongs in a mode definition.
 */

export const MODE_IDS = ["coding", "behavioral", "system-design"] as const;
export type ModeId = (typeof MODE_IDS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const LANGUAGES = ["python", "javascript", "sql"] as const;
export type Language = (typeof LANGUAGES)[number];

/** What an interview on a random problem can be in. SQL is only for problems picked from the list. */
export const GENERAL_LANGUAGES: readonly Language[] = ["python", "javascript"];

export const LANGUAGE_LABELS: Record<Language, string> = {
  python: "Python",
  javascript: "JavaScript",
  sql: "SQL",
};

/** `planned` modes are not shown in the app and cannot be started. */
export type ModeStatus = "live" | "planned";

export type WorkspaceKind = "code-editor" | "conversation" | "whiteboard";

/** Kinds of entries a mode writes to the interview's event log. */
export type EvidenceType =
  | "transcript"
  | "code-snapshot"
  | "test-run"
  | "board-snapshot"
  | "hint"
  | "phase-change";

export interface Phase {
  id: string;
  name: string;
  targetMinutes: number;
  /** What the interviewer is trying to learn in this phase. */
  goal: string;
}

export interface RubricItem {
  id: string;
  name: string;
  description: string;
  /** `tests` means the score comes from test results, never from a model. */
  scoredBy: "model" | "tests";
  /** `words` means only what the candidate said counts as proof: never their code, test runs or hints. */
  proof?: "words";
}

export interface ModeDefinition {
  id: ModeId;
  name: string;
  tagline: string;
  status: ModeStatus;
  workspace: WorkspaceKind;
  phases: readonly Phase[];
  evidence: readonly EvidenceType[];
  rubric: readonly RubricItem[];
  options: {
    difficulties: readonly Difficulty[];
    /** Empty when the mode has no programming language choice. */
    languages: readonly Language[];
  };
  /** Building blocks for the interviewer's instructions. */
  prompt: {
    role: string;
    goals: readonly string[];
    avoid: readonly string[];
  };
}
