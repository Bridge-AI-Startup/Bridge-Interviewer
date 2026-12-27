import type { Difficulty, Language } from "@interviewer/shared";
import type { Accepts } from "./accepts";

export type Compare = "exact" | "unordered" | "unordered-groups";

/**
 * One coded step of a problem: its own statement, function and tests. Part 1
 * is the problem itself; later parts are its prepared follow-ups.
 */
export interface PartDef {
  title: string;
  /** For a follow-up: one line saying what changed from the part before. */
  whatsNew?: string;
  /** Markdown. Original wording: never copied from other sites. */
  statement: string;
  /** Parameter names, the same in every language. */
  params: string[];
  /** What the statement promises about each parameter, and about them together. Custom tests must keep to it. */
  accepts: Accepts[];
  acceptsTogether?: (...args: never[]) => string | null;
  functionName: Record<Language, string>;
  examples: { args: unknown[]; explanation?: string }[];
  /** Hidden test inputs. Expected outputs come from `solve`. */
  tests: unknown[][];
  compare: Compare;
  /** Trusted reference solution used to compute expected outputs. */
  solve: (...args: never[]) => unknown;
  expectedApproach: string;
  commonMistakes: string[];
  hints: [string, string, string];
  complexity: { time: string; space: string };
  /** Reference solutions, used only by tests to check the harness. */
  reference: Record<Language, string>;
}

export type FollowUpDef = PartDef & { whatsNew: string };

export interface ProblemDef extends PartDef {
  id: string;
  difficulty: Difficulty;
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
