import type { Difficulty, Language, PublicProblem } from "@interviewer/shared";
import { balancedBracketsProblem, longestRunProblem, pairSumProblem } from "./easy";
import { shortestWindowProblem, trappedWaterProblem, windowMaximumsProblem } from "./hard";
import {
  groupAnagramsProblem,
  longestUniqueProblem,
  mergeIntervalsProblem,
  productsExceptSelfProblem,
} from "./medium";
import type { ProblemDef } from "./types";

export type { Compare, ProblemDef } from "./types";

export const PROBLEMS: readonly ProblemDef[] = [
  pairSumProblem,
  balancedBracketsProblem,
  longestRunProblem,
  groupAnagramsProblem,
  mergeIntervalsProblem,
  longestUniqueProblem,
  productsExceptSelfProblem,
  windowMaximumsProblem,
  trappedWaterProblem,
  shortestWindowProblem,
];

export function getProblem(id: string): ProblemDef {
  const problem = PROBLEMS.find((p) => p.id === id);
  if (!problem) throw new Error(`Unknown problem: ${id}`);
  return problem;
}

/** Picks a problem of this difficulty, preferring ones this person hasn't seen. */
export function chooseProblem(difficulty: Difficulty, seenIds: string[], random = Math.random): ProblemDef {
  const pool = PROBLEMS.filter((p) => p.difficulty === difficulty);
  const fresh = pool.filter((p) => !seenIds.includes(p.id));
  const options = fresh.length > 0 ? fresh : pool;
  return options[Math.floor(random() * options.length)]!;
}

export function expectedOutput(problem: ProblemDef, args: unknown[]): unknown {
  // structuredClone: solve must never see (or change) the stored inputs.
  return (problem.solve as (...a: unknown[]) => unknown)(...structuredClone(args));
}

function formatValue(value: unknown, language: Language): string {
  const json = JSON.stringify(value, null, 0) ?? "null";
  if (language === "python") {
    return json.replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None");
  }
  return json;
}

export function formatInput(problem: ProblemDef, args: unknown[], language: Language = "javascript"): string {
  return problem.params.map((name, i) => `${name} = ${formatValue(args[i], language)}`).join(", ");
}

export function formatOutput(value: unknown, language: Language = "javascript"): string {
  return formatValue(value, language);
}

export function starterCode(problem: ProblemDef, language: Language): string {
  const name = problem.functionName[language];
  const params = problem.params.join(", ");
  if (language === "python") return `def ${name}(${params}):\n    # Write your solution here\n    pass\n`;
  return `function ${name}(${params}) {\n  // Write your solution here\n}\n`;
}

export function toPublicProblem(problem: ProblemDef, language: Language): PublicProblem {
  return {
    id: problem.id,
    title: problem.title,
    difficulty: problem.difficulty,
    statement: problem.statement,
    examples: problem.examples.map((e) => ({
      input: formatInput(problem, e.args, language),
      output: formatOutput(expectedOutput(problem, e.args), language),
      ...(e.explanation ? { explanation: e.explanation } : {}),
    })),
    starterCode: { python: starterCode(problem, "python"), javascript: starterCode(problem, "javascript") },
  };
}
