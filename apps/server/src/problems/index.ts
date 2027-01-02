import { COMPILED_LANGUAGES, contentLanguage, GENERAL_LANGUAGES, withBorrowers, type Difficulty, type Language, type PublicPart, type PublicProblem } from "@interviewer/shared";
import { balancedBracketsProblem, largestNumberProblem, longestRunProblem, pairSumProblem } from "./easy";
import { shortestWindowProblem, trappedWaterProblem, windowMaximumsProblem } from "./hard";
import {
  groupAnagramsProblem,
  longestUniqueProblem,
  mergeIntervalsProblem,
  productsExceptSelfProblem,
} from "./medium";
import { FOLLOW_UPS } from "./followups";
import { typedStarter, type Typed } from "./typed";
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

/** Java and C++ for a problem written in code: the same typed starters the stored problems get, worked out from its tests. */
function withCompiled(problem: ProblemDef): ProblemDef {
  const name = (part: PartDef) => part.functionName.javascript!;
  const parts: PartDef[] = [problem, ...(problem.followUps ?? [])];
  const typed = parts.map((part) => {
    const answered = (args: unknown[]) => ({ args, expected: expectedOutput(part, args) });
    const params = part.params.map((param) => ({ name: param, type: "" }));
    return typedStarter({ params, functionName: name(part), examples: part.examples.map((e) => answered(e.args)), compare: part.compare, starter: part.starter, driver: part.driver }, part.tests.map(answered));
  });
  if (typed.some((t) => "unsupported" in t)) return problem;
  const [first, ...rest] = parts.map((part, i) => {
    const one = typed[i] as Extract<Typed, { starter: unknown }>;
    return {
      ...part,
      functionName: { ...part.functionName, java: name(part), cpp: name(part) },
      starter: { ...part.starter, ...one.starter },
      ...(one.driver && part.driver ? { driver: { ...part.driver, java: one.driver, cpp: one.driver } } : {}),
    };
  });
  return { ...(first as ProblemDef), languages: [...(problem.languages ?? GENERAL_LANGUAGES), ...COMPILED_LANGUAGES], followUps: rest as ProblemDef["followUps"] };
}

const problems: ProblemDef[] = BASE_PROBLEMS.map((p) => withCompiled({ ...p, topics: TOPICS[p.id] ?? [], followUps: FOLLOW_UPS[p.id] ?? [] }));
/** The problems in code, plus the database's once `loadProblems` has run. */
export const PROBLEMS: readonly ProblemDef[] = problems;

export function addProblems(added: ProblemDef[]): void {
  for (const problem of added) {
    if (problems.some((p) => p.id === problem.id)) throw new Error(`Two problems have the id ${problem.id}`);
    problems.push(problem);
  }
}

export const languagesOf = (problem: ProblemDef): readonly Language[] => (problem.languages ? withBorrowers(problem.languages) : GENERAL_LANGUAGES);

/** What people can see and start. */
export const listedProblems = () => PROBLEMS.filter((p) => !p.hidden);

export function getProblem(id: string): ProblemDef {
  const problem = PROBLEMS.find((p) => p.id === id);
  if (!problem) throw new Error(`Unknown problem: ${id}`);
  return problem;
}

/** The name to define in a language, and the driver that calls it. TypeScript uses JavaScript's. */
export const functionNameIn = (part: Pick<PartDef, "functionName">, language: Language): string | undefined =>
  part.functionName[language] ?? part.functionName[contentLanguage(language)];
export const driverIn = (part: Pick<PartDef, "driver">, language: Language): string | undefined => part.driver?.[language] ?? part.driver?.[contentLanguage(language)];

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
export function chooseProblem(difficulty: Difficulty, seenIds: string[], random = Math.random, language?: Language | null): ProblemDef {
  const ofLevel = listedProblems().filter((p) => p.difficulty === difficulty && (p.kind ?? "algorithm") === "algorithm");
  // Not every problem is ready in Java and C++. With none at this level, any will do: the room falls back to its starter.
  const inLanguage = language ? ofLevel.filter((p) => languagesOf(p).includes(language)) : ofLevel;
  const pool = inLanguage.length > 0 ? inLanguage : ofLevel;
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
  if (writtenStarter(part, language)) return `They start from this code:\n${starterCode(part, language)}`;
  return `They write a function named ${functionNameIn(part, language)}(${part.params.join(", ")}).`;
}

const writtenStarter = (part: Pick<PartDef, "starter">, language: Language): string | undefined => part.starter?.[language] ?? part.starter?.[contentLanguage(language)];

export function starterCode(part: Pick<PartDef, "functionName" | "params" | "starter">, language: Language, partIndex = 0): string {
  const written = writtenStarter(part, language);
  if (written !== undefined) return written;
  // A part that is one function on plain values has no written starter in Python or JavaScript.
  if (COMPILED_LANGUAGES.includes(language) || (part.starter && Object.keys(part.starter).some((l) => !COMPILED_LANGUAGES.includes(l as Language)))) return "";
  const name = functionNameIn(part, language);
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
    functionName: functionNameIn(part, language) ?? "",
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
