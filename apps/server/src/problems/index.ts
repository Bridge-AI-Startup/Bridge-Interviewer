import { GENERAL_LANGUAGES, type Difficulty, type Language, type PublicPart, type PublicProblem } from "@interviewer/shared";
import { balancedBracketsProblem, largestNumberProblem, longestRunProblem, pairSumProblem } from "./easy";
import { shortestWindowProblem, trappedWaterProblem, windowMaximumsProblem } from "./hard";
import {
  groupAnagramsProblem,
  longestUniqueProblem,
  mergeIntervalsProblem,
  productsExceptSelfProblem,
} from "./medium";
import { FOLLOW_UPS } from "./followups";
import type { PartDef, ProblemDef } from "./types";

export type { Compare, FollowUpDef, PartDef, ProblemDef, TestCase } from "./types";

const BASE_PROBLEMS: readonly ProblemDef[] = [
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
  largestNumberProblem,
];

const TOPICS: Record<string, string[]> = {
  [pairSumProblem.id]: ["Array", "Hash Table"],
  [balancedBracketsProblem.id]: ["String", "Stack"],
  [longestRunProblem.id]: ["Array"],
  [groupAnagramsProblem.id]: ["Array", "Hash Table", "String", "Sorting"],
  [mergeIntervalsProblem.id]: ["Array", "Sorting"],
  [longestUniqueProblem.id]: ["Hash Table", "String", "Sliding Window"],
  [productsExceptSelfProblem.id]: ["Array", "Prefix Sum"],
  [windowMaximumsProblem.id]: ["Array", "Queue", "Sliding Window", "Monotonic Queue"],
  [trappedWaterProblem.id]: ["Array", "Two Pointers"],
  [shortestWindowProblem.id]: ["Hash Table", "String", "Sliding Window"],
  [largestNumberProblem.id]: ["Array"],
};

const problems: ProblemDef[] = BASE_PROBLEMS.map((p) => ({ ...p, topics: TOPICS[p.id] ?? [], followUps: FOLLOW_UPS[p.id] ?? [] }));
/** The problems in code, plus the database's once `loadProblems` has run. */
export const PROBLEMS: readonly ProblemDef[] = problems;

export function addProblems(added: ProblemDef[]): void {
  for (const problem of added) {
    if (problems.some((p) => p.id === problem.id)) throw new Error(`Two problems have the id ${problem.id}`);
    problems.push(problem);
  }
}

export const languagesOf = (problem: ProblemDef): readonly Language[] => problem.languages ?? GENERAL_LANGUAGES;

/** What people can see and start. */
export const listedProblems = () => PROBLEMS.filter((p) => !p.hidden);

export function getProblem(id: string): ProblemDef {
  const problem = PROBLEMS.find((p) => p.id === id);
  if (!problem) throw new Error(`Unknown problem: ${id}`);
  return problem;
}

/** How many parts a problem has, counting the problem itself. */
export const partCount = (problem: ProblemDef): number => 1 + (problem.followUps?.length ?? 0);

/** Part 0 is the problem itself; part 1 is its first follow-up. */
export function getPart(problem: ProblemDef, index: number): PartDef {
  if (index <= 0) return problem;
  const part = problem.followUps?.[index - 1];
  if (!part) throw new Error(`Problem ${problem.id} has no part ${index + 1}`);
  return part;
}

/** The simplest problem. Tests use it; it was once everyone's first interview, and is now an ordinary easy one. */
export const STARTER_PROBLEM_ID = largestNumberProblem.id;

/** Picks a problem of the chosen difficulty, preferring ones the person hasn't seen. */
export function chooseProblem(difficulty: Difficulty, seenIds: string[], random = Math.random): ProblemDef {
  const pool = listedProblems().filter((p) => p.difficulty === difficulty && (p.kind ?? "algorithm") === "algorithm");
  const fresh = pool.filter((p) => !seenIds.includes(p.id));
  const options = fresh.length > 0 ? fresh : pool;
  return options[Math.floor(random() * options.length)]!;
}

export function expectedOutput(problem: Pick<PartDef, "solve">, args: unknown[]): unknown {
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

export function formatInput(problem: Pick<PartDef, "params">, args: unknown[], language: Language = "javascript"): string {
  // The statements that make the tables, as they are.
  if (language === "sql") return String(args[0]);
  return problem.params.map((name, i) => `${name} = ${formatValue(args[i], language)}`).join(", ");
}

/** Reads one box of a custom test: JSON, or Python's single-quoted text. */
function parseValue(source: string): unknown {
  try {
    return JSON.parse(source);
  } catch {
    // Only where swapping the quotes can't change what the text says.
    if (/["\\]/.test(source)) return undefined;
    try {
      return JSON.parse(source.replaceAll("'", '"'));
    } catch {
      return undefined;
    }
  }
}

/** A custom test's arguments from what the person typed, one entry per parameter, or what's wrong with it. */
export function readCustomInput(part: PartDef, typed: string[]): { args: unknown[] } | { wrong: string } {
  if (part.customTests === false) return { wrong: "This problem doesn't take custom tests." };
  if (typed.length !== part.params.length) return { wrong: `This part takes ${part.params.length} ${part.params.length === 1 ? "input" : "inputs"}.` };
  const args = typed.map(parseValue);
  for (const [i, name] of part.params.entries()) {
    if (args[i] === undefined) return { wrong: `${name} isn't written as a value. Use something like ${formatValue(part.examples[0]!.args[i], "javascript")}` };
    const wrong = part.accepts[i]!(args[i]);
    if (wrong) return { wrong: `${name} ${wrong}.` };
  }
  const wrong = (part.acceptsTogether as ((...a: unknown[]) => string | null) | undefined)?.(...args);
  return wrong ? { wrong } : { args };
}

export function formatOutput(value: unknown, language: Language = "javascript"): string {
  return formatValue(value, language);
}

/** One line for the interviewer: what the candidate has to write. */
export function describeTask(part: PartDef, language: Language): string {
  if (part.starter) return `They start from this code:\n${starterCode(part, language)}`;
  return `They write a function named ${part.functionName[language]}(${part.params.join(", ")}).`;
}

export function starterCode(part: Pick<PartDef, "functionName" | "params" | "starter">, language: Language, partIndex = 0): string {
  if (part.starter) return part.starter[language] ?? "";
  const name = part.functionName[language];
  const params = part.params.join(", ");
  const note = partIndex > 0 ? `Part ${partIndex + 1}: write your solution here` : "Write your solution here";
  if (language === "python") return `def ${name}(${params}):\n    # ${note}\n    pass\n`;
  return `function ${name}(${params}) {\n  // ${note}\n}\n`;
}

function formatExamples(part: PartDef, language: Language) {
  return part.examples.map((e) => ({
    input: formatInput(part, e.args, language),
    output: formatOutput(expectedOutput(part, e.args), language),
    ...(e.explanation ? { explanation: e.explanation } : {}),
  }));
}

function toPublicPart(part: PartDef, index: number, language: Language): PublicPart {
  return {
    index,
    title: part.title,
    whatsNew: part.whatsNew ?? null,
    statement: part.statement,
    examples: formatExamples(part, language),
    functionName: part.functionName[language] ?? "",
    inputs: part.customTests === false ? [] : part.params.map((name, i) => ({ name, example: formatValue(part.examples[0]!.args[i], language) })),
    starterCode: { [language]: starterCode(part, language, index) },
  };
}

/** `reached` is the current part's index: later parts are never sent to the browser. */
export function toPublicProblem(problem: ProblemDef, language: Language, reached = 0): PublicProblem {
  const last = Math.min(Math.max(reached, 0), partCount(problem) - 1);
  return {
    id: problem.id,
    title: problem.title,
    difficulty: problem.difficulty,
    statement: problem.statement,
    examples: formatExamples(problem, language),
    starterCode: { [language]: starterCode(problem, language) },
    parts: Array.from({ length: last + 1 }, (_, i) => toPublicPart(getPart(problem, i), i, language)),
  };
}
