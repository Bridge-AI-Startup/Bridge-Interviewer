import type { Difficulty, Language } from "@interviewer/shared";

export type Compare = "exact" | "unordered" | "unordered-groups";

export interface ProblemDef {
  id: string;
  title: string;
  difficulty: Difficulty;
  /** Markdown. Original wording: never copied from other sites. */
  statement: string;
  /** Parameter names, the same in every language. */
  params: string[];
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
