import type { Difficulty, Language } from "@interviewer/shared";
import { Problem, ProblemTests } from "../models/problem";
import { canonical } from "../runner/compare";
import { ofType } from "./accepts";
import { addProblems } from "./index";
import type { Compare, FollowUpDef, PartDef, ProblemDef, TestCase } from "./types";

/** A part as saved in the database: plain data, with code as text. */
export interface StoredPart {
  title: string;
  whatsNew?: string;
  statement: string;
  params: { name: string; type: string }[];
  functionName: string;
  examples: (TestCase & { explanation?: string })[];
  compare: Compare;
  checker?: string;
  inputRules: string;
  expectedApproach: string;
  commonMistakes: string[];
  hints: [string, string, string];
  complexity: { time: string; space: string };
  reference: Record<Language, string>;
}

export interface StoredProblem {
  _id: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  hidden: boolean;
  parts: StoredPart[];
}

export const testsId = (problemId: string, part: number) => `${problemId}:${part}`;

function toPart(problemId: string, part: StoredPart, index: number): PartDef {
  const answers = new Map(part.examples.map((e) => [canonical(e.args), e.expected]));
  return {
    title: part.title,
    ...(part.whatsNew ? { whatsNew: part.whatsNew } : {}),
    statement: part.statement,
    params: part.params.map((p) => p.name),
    accepts: part.params.map((p) => ofType(p.type)),
    functionName: { python: part.functionName, javascript: part.functionName },
    examples: part.examples.map(({ args, explanation }) => ({ args, ...(explanation ? { explanation } : {}) })),
    tests: [],
    loadTests: async () => {
      const doc = await ProblemTests.findById(testsId(problemId, index)).lean();
      if (!doc) throw new Error(`No hidden tests saved for ${testsId(problemId, index)}`);
      return JSON.parse(doc.tests) as TestCase[];
    },
    compare: part.compare,
    ...(part.checker ? { checker: part.checker } : {}),
    inputRules: part.inputRules,
    // Only the examples' answers are known here. Hidden tests carry theirs, and custom tests are worked out in a sandbox.
    solve: ((...args: unknown[]) => {
      const key = canonical(args);
      if (!answers.has(key)) throw new Error(`${problemId}: no saved answer for that input`);
      return answers.get(key);
    }) as PartDef["solve"],
    expectedApproach: part.expectedApproach,
    commonMistakes: part.commonMistakes,
    hints: part.hints,
    complexity: part.complexity,
    reference: part.reference,
  };
}

export function toProblem(doc: StoredProblem): ProblemDef {
  const [first, ...rest] = doc.parts.map((part, i) => toPart(doc._id, part, i));
  return {
    ...first!,
    id: doc._id,
    title: doc.title,
    difficulty: doc.difficulty,
    topics: doc.topics,
    hidden: doc.hidden,
    followUps: rest as FollowUpDef[],
  };
}

/** Adds the database's problems to the ones in code. Runs once, when the server starts. */
export async function loadProblems(): Promise<number> {
  const docs = await Problem.find().lean<StoredProblem[]>();
  addProblems(docs.map(toProblem));
  return docs.length;
}
