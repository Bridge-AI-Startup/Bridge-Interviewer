import type { Difficulty, Language } from "@interviewer/shared";
import type { Accepts } from "./accepts";

/** "approx" allows 1e-5 on decimals. "checker" asks the part's own `checker`, for problems with several right answers. */
export const COMPARES = ["exact", "unordered", "unordered-groups", "approx", "checker"] as const;
export type Compare = (typeof COMPARES)[number];

export interface TestCase {
  args: unknown[];
  expected: unknown;
}

/**
 * One coded step of a problem: its own statement, function and tests. Part 1
 * is the problem itself; later parts are its prepared follow-ups.
 */
export interface PartDef {
  title: string;
  /** For a follow-up: one line saying what changed from the part before. */
  whatsNew?: string;
  /** Markdown. In code, original wording only. Imported text stays in the database. */
  statement: string;
  /** Parameter names, the same in every language. */
  params: string[];
  /** What the statement promises about each parameter, and about them together. Custom tests must keep to it. */
  accepts: Accepts[];
  acceptsTogether?: (...args: never[]) => string | null;
  functionName: Partial<Record<Language, string>>;
  /** What the editor starts with, when it isn't one function on plain values. */
  starter?: Partial<Record<Language, string>>;
  /** How to call the candidate's code then. See runner/prelude.ts. */
  driver?: Partial<Record<Language, string>>;
  /** Runs in the image with numpy, torch and Postgres. */
  heavy?: boolean;
  /** False when the candidate can't write a test of their own. */
  customTests?: boolean;
  examples: { args: unknown[]; explanation?: string }[];
  /** Hidden test inputs. Expected outputs come from `solve`. */
  tests: unknown[][];
  /** Stored problems only: reads the hidden tests, with their answers, when code runs. */
  loadTests?: () => Promise<TestCase[]>;
  compare: Compare;
  /** With compare "approx": the decimals the answer is rounded to, so one unit in the last one is allowed. */
  places?: number;
  /** With compare "checker": JavaScript defining check(args, expected, actual), true when `actual` is right. */
  checker?: string;
  /** Stored problems only: Python defining check_input(...), which returns what's wrong with a custom test, or None. */
  inputRules?: string;
  /** Trusted reference solution used to compute expected outputs. */
  solve: (...args: never[]) => unknown;
  expectedApproach: string;
  commonMistakes: string[];
  hints: [string, string, string];
  complexity: { time: string; space: string };
  /** Reference solutions, used only by tests to check the harness. */
  reference: { python: string; javascript: string };
}

export type FollowUpDef = PartDef & { whatsNew: string };

export const PROBLEM_KINDS = ["algorithm", "ml", "sql", "lesson"] as const;
export type ProblemKind = (typeof PROBLEM_KINDS)[number];

export interface ProblemDef extends PartDef {
  id: string;
  difficulty: Difficulty;
  topics?: string[];
  /** Anything but "algorithm" is only started by choosing it. */
  kind?: ProblemKind;
  /** Left out: Python and JavaScript. */
  languages?: Language[];
  /** Off the list and never picked, but old interviews on it still open. */
  hidden?: boolean;
  /**
   * Prepared, harder follow-ups, in order. The same for every candidate: the
   * interviewer moves to the next one once the current part's hidden tests pass.
   */
  followUps?: FollowUpDef[];
}

/** Small deterministic random generator, so large tests are the same every run. */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 1 | state) + 0x6d2b79f5) >>> 0;
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInts(seed: number, count: number, min: number, max: number): number[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => min + Math.floor(random() * (max - min + 1)));
}

export function randomString(seed: number, length: number, alphabet: string): string {
  const random = seededRandom(seed);
  return Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
}
