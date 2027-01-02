/**
 * An interview mode describes everything the engine needs to run one kind of
 * interview. The engine itself must stay mode-agnostic: anything specific to
 * coding, behavioral or system design belongs in a mode definition.
 */

export const MODE_IDS = ["coding", "behavioral", "system-design"] as const;
export type ModeId = (typeof MODE_IDS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const LANGUAGES = ["python", "javascript", "typescript", "java", "cpp", "sql"] as const;
export type Language = (typeof LANGUAGES)[number];

/** What an interview on a random problem can be in. SQL is only for problems picked from the list. */
export const GENERAL_LANGUAGES: readonly Language[] = ["python", "javascript", "typescript"];

/** What someone can choose to practise in. A problem that isn't ready in the chosen one starts in one it has. */
export const PICKABLE_LANGUAGES: readonly Language[] = ["python", "java", "cpp", "javascript", "typescript"];

/** Compiled before they run, with typed starter code made for each problem. Only problems that list them have it. */
export const COMPILED_LANGUAGES: readonly Language[] = ["java", "cpp"];

/**
 * The language whose starter code, function names and test driver a language uses.
 * TypeScript runs as JavaScript once its types are taken out, so it borrows JavaScript's.
 */
export const contentLanguage = (language: Language): Language => (language === "typescript" ? "javascript" : language);

/**
 * A follow-up's starter code joined to the code written so far. Java's new method goes inside
 * the class that is already there; everywhere else the new code goes underneath.
 */
export function addStarter(language: Language, code: string, starter: string): string {
  const method = language === "java" ? /^(?:\/\*\*[\s\S]*?\*\/\s*)?class Solution \{\n([\s\S]*?)\n\}\s*$/.exec(starter)?.[1] : undefined;
  const end = code.lastIndexOf("}");
  if (method !== undefined && end >= 0 && /class\s+Solution\b/.test(code)) return `${code.slice(0, end).trimEnd()}\n\n${method}\n${code.slice(end)}`;
  return `${code.trimEnd()}\n\n\n${starter}`;
}

/** A problem written for these languages can be solved in these: TypeScript comes with JavaScript. */
export const withBorrowers = (languages: readonly Language[]): Language[] =>
  languages.flatMap((l) => (l === "javascript" && !languages.includes("typescript") ? [l, "typescript" as const] : [l]));

export const LANGUAGE_LABELS: Record<Language, string> = {
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  java: "Java",
  cpp: "C++",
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
