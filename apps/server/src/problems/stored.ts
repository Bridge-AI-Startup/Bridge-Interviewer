import { COMPILED_LANGUAGES, GENERAL_LANGUAGES, withBorrowers, type Difficulty, type Language, type ProblemKind } from "@interviewer/shared";
import { query } from "../db/pool";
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
  places?: number;
  checker?: string;
  /** Left out: no custom tests. */
  inputRules?: string;
  starter?: Partial<Record<Language, string>>;
  driver?: Partial<Record<Language, string>>;
  expectedApproach: string;
  commonMistakes: string[];
  hints: [string, string, string];
  complexity: { time: string; space: string };
  /** For SQL, `python` holds the query. */
  reference: { python: string; javascript: string };
}

export interface StoredProblem {
  _id: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  hidden: boolean;
  kind?: ProblemKind;
  languages?: Language[];
  parts: StoredPart[];
}

export const testsId = (problemId: string, part: number) => `${problemId}:${part}`;

function toPart({ _id: problemId, kind }: StoredProblem, part: StoredPart, index: number): PartDef {
  const answers = new Map(part.examples.map((e) => [canonical(e.args), e.expected]));
  return {
    title: part.title,
    ...(part.whatsNew ? { whatsNew: part.whatsNew } : {}),
    statement: part.statement,
    params: part.params.map((p) => p.name),
    accepts: part.params.map((p) => ofType(p.type)),
    functionName: { python: part.functionName, javascript: part.functionName, typescript: part.functionName, java: part.functionName, cpp: part.functionName, sql: part.functionName },
    ...(part.starter ? { starter: part.starter } : {}),
    ...(part.driver ? { driver: part.driver } : {}),
    heavy: kind === "ml" || kind === "sql",
    customTests: Boolean(part.inputRules),
    examples: part.examples.map(({ args, explanation }) => ({ args, ...(explanation ? { explanation } : {}) })),
    tests: [],
    loadTests: async () => {
      const doc = await ProblemTests.findById(testsId(problemId, index)).lean();
      if (!doc) throw new Error(`No hidden tests saved for ${testsId(problemId, index)}`);
      return JSON.parse(doc.tests) as TestCase[];
    },
    compare: part.compare,
    ...(part.places === undefined ? {} : { places: part.places }),
    ...(part.checker ? { checker: part.checker } : {}),
    ...(part.inputRules ? { inputRules: part.inputRules } : {}),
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
  const [first, ...rest] = doc.parts.map((part, i) => toPart(doc, part, i));
  // Java and C++ are offered where every part has their typed starter (scripts/add-typed-languages.ts).
  const compiled = COMPILED_LANGUAGES.filter((l) => !doc.languages?.includes(l) && doc.parts.every((part) => part.starter?.[l]));
  const languages = compiled.length > 0 ? [...withBorrowers(doc.languages ?? GENERAL_LANGUAGES), ...compiled] : doc.languages;
  return {
    ...first!,
    id: doc._id,
    title: doc.title,
    difficulty: doc.difficulty,
    topics: doc.topics,
    kind: doc.kind ?? "algorithm",
    ...(languages ? { languages } : {}),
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

/** Adds or updates a problem and its hidden tests, one list per part. */
export async function saveProblem({ problem, tests }: { problem: StoredProblem; tests: TestCase[][] }): Promise<void> {
  // Tests first: a problem is never listed without them.
  for (const [i, part] of tests.entries()) {
    await query(`insert into problem_tests (id, tests) values ($1, $2) on conflict (id) do update set tests = excluded.tests`, [testsId(problem._id, i), JSON.stringify(part)]);
  }
  // A re-import keeps whether the problem is hidden: that is set by hand afterwards.
  await query(
    `insert into problems (id, title, difficulty, topics, kind, languages, hidden, parts) values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
     on conflict (id) do update set title = excluded.title, difficulty = excluded.difficulty, topics = excluded.topics,
       kind = excluded.kind, languages = excluded.languages, parts = excluded.parts`,
    [problem._id, problem.title, problem.difficulty, problem.topics, problem.kind ?? "algorithm", problem.languages ?? null, problem.hidden, JSON.stringify(problem.parts)],
  );
}
