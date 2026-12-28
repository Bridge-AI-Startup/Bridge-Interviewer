/**
 * Fills in what data/problems/problems.json lacks (solutions, hidden tests, input rules,
 * hints, a follow-up), checks it in E2B sandboxes and saves it to the database.
 * Costs OpenAI and E2B money: try --limit first. Restart the server afterwards.
 *   npm run import:problems -w @interviewer/server -- --limit 5
 *   --kind plain  which problems: plain (default), driver, ml, sql or lesson. ml and sql need build:sandbox first
 *   --only <id>   just this one, again even if it was done before
 *   --budget 50   stop starting problems once this many OpenAI dollars are spent (default 50)
 *   --sandboxes 8 E2B sandboxes to use at once (default 8)
 *   --dry-run     don't touch the database
 * Finished problems are kept in data/problems/generated and reused, so a rerun carries on.
 * The text and answers must stay in data/ and the database: the repo is public.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import mongoose from "mongoose";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { loadConfig } from "../src/config";
import { Problem, ProblemTests } from "../src/models/problem";
import { ofType } from "../src/problems/accepts";
import { PROBLEMS } from "../src/problems";
import { testsId, type StoredPart, type StoredProblem } from "../src/problems/stored";
import { COMPARES, type TestCase } from "../src/problems/types";
import { canonical } from "../src/runner/compare";
import { E2BRunner } from "../src/runner/e2b";
import { NODE_PRELUDE, PYTHON_PRELUDE, SQL_DRIVER } from "../src/runner/prelude";
import type { Language } from "@interviewer/shared";
import { isRight } from "../src/services/runs";
import { inventedValues, KINDS, kindOf, readLoose, readProblem, type Kind, type LooseProblem, type RawProblem, type SourceProblem } from "./problem-source";

const MODEL = "gpt-6.2-sol";
const PRICE = { input: 2, cached: 0.1, output: 10 }; // dollars per million tokens, 2026-12-28
const TRIES = 3;
const MAX_TEST_CHARS = 200_000;
/** Problems whose trick is that the answer never changes. */
const SAME_ANSWER = ["stoneGame"];
const DATA = path.resolve(import.meta.dirname, "../../../data/problems");

const { values: options } = parseArgs({ options: { limit: { type: "string" }, kind: { type: "string", default: "plain" }, only: { type: "string" }, budget: { type: "string", default: "50" }, sandboxes: { type: "string", default: "8" }, "dry-run": { type: "boolean" } } });
const limit = options.limit ? Number(options.limit) : Infinity;
if (!(limit > 0)) throw new Error("--limit needs a number above 0");
const kind = options.kind as Kind;
if (!KINDS.includes(kind)) throw new Error(`--kind is one of ${KINDS.join(", ")}`);
const heavy = kind === "ml" || kind === "sql";
// E2B's free plan allows 10 at once. Problems mostly wait for OpenAI, so three share each sandbox.
const SANDBOXES = Number(options.sandboxes);
if (!(SANDBOXES > 0)) throw new Error("--sandboxes needs a number above 0");
const WORKERS = SANDBOXES * 3;
// Includes starting up, and loading torch takes a second or two.
const MAX_LARGE_MS = heavy ? 4000 : 1500;
const budget = Number(options.budget);
if (!(budget > 0)) throw new Error("--budget needs a number above 0");

const Material = z.object({
  python: z.string(),
  javascript: z.string(),
  brute_python: z.string(),
  input_rules_python: z.string(),
  random_input_python: z.string(),
  large_inputs_python: z.string(),
  edge_cases_json: z.array(z.string()),
  compare: z.enum(COMPARES),
  checker_javascript: z.string().nullable(),
  expected_approach: z.string(),
  common_mistakes: z.array(z.string()),
  hints: z.array(z.string()).length(3),
  time_complexity: z.string(),
  space_complexity: z.string(),
});
type Material = z.infer<typeof Material>;
const Generated = z.object({
  main: Material,
  follow_up: z.object({
    title: z.string(),
    whats_new: z.string(),
    statement: z.string(),
    function_name: z.string(),
    params: z.array(z.object({ name: z.string(), type: z.string() })),
    examples: z.array(z.object({ args_json: z.string(), explanation: z.string() })),
    material: Material,
  }),
});
type Generated = z.infer<typeof Generated>;

/** For problems that aren't one function on plain values: the model also says how to call the code. */
const LoosePart = z.object({
  function_name: z.string(),
  params: z.array(z.object({ name: z.string(), type: z.string() })),
  examples: z.array(z.object({ args_json: z.string(), expected_json: z.string(), explanation: z.string() })),
  starter_python: z.string(),
  starter_javascript: z.string(),
  driver_python: z.string(),
  driver_javascript: z.string(),
  material: Material,
});
const LooseMain = z.object({ statement: z.string(), main: LoosePart });
const LooseGenerated = LooseMain.extend({ follow_up: LoosePart.extend({ title: z.string(), whats_new: z.string(), statement: z.string() }) });
type LoosePart = z.infer<typeof LoosePart>;

const INSTRUCTIONS = `You prepare coding problems for a practice interview app. You get one problem. Write the material its interviewer and test runner need, for the problem itself ("main") and for one harder follow-up.

For each of the two:
- python: a correct, efficient solution as a plain top-level function with exactly the given function name and parameter names. No Solution class, no type annotations that need imports, standard library only. Include every import and helper it needs. It returns plain JSON values (lists, not tuples or sets).
- javascript: the same function in plain JavaScript, written independently, no imports or exports. Numbers beyond 2^53 lose precision: where intermediate values get that large, use BigInt and return a Number.
- brute_python: the same function name again, written as the most obviously correct slow solution, following the statement literally. Use a different method from "python". It only runs on tiny inputs.
- input_rules_python: check_input(<same parameters>) returning None when the input keeps every promise the statement makes (sizes, ranges, allowed characters, sortedness, uniqueness, a guaranteed answer), or a short sentence naming the parameter and what is wrong, such as "k can't be larger than the length of nums." Value types are already checked. It must be fast on the largest input.
- random_input_python: random_input(rng) returning a list of arguments in parameter order: a small valid random input (sizes about 1 to 8, small values) that often gives interesting answers. rng is a random.Random.
- large_inputs_python: large_inputs() returning a list of 1 or 2 argument lists, seeded and valid, big enough that a noticeably slower approach takes over 2 seconds, while the efficient Python solution stays under half a second. Each at most 150,000 characters as JSON, so about 20,000 numbers.
- edge_cases_json: 5 to 8 valid inputs that catch common bugs. Each is a JSON array of the arguments in order.
- compare: "exact" when only one answer is right. "unordered" when it is a list whose order doesn't matter. "unordered-groups" when the order inside each inner list doesn't matter either. "approx" when it contains decimals. "checker" when different answers can be right in any other way.
- checker_javascript: only with "checker", otherwise null. function check(args, expected, actual) returning true exactly when actual is a right answer for args. expected is one right answer. actual comes from someone's code and may be any JSON value. No access to anything but its arguments.
- expected_approach: two or three sentences for the interviewer. common_mistakes: 2 to 4 short sentences.
- hints: three, from a gentle question to nearly the idea. None gives code.
- time_complexity and space_complexity: like "O(n log n)".

The follow-up is what an interviewer would ask next: the same setting with one meaningful change that needs a new idea, solvable in about 10 minutes by someone who solved the main problem. Not merely "handle bigger input".
- title: 2 to 5 words. whats_new: one sentence saying what changed.
- statement: Markdown, complete by itself, ending with a **Constraints** heading and a "- " list. Leave examples out of it. Say exactly what to return in every case, including ties and when there is no answer. Prefer a single right answer.
- function_name: new, in the same style. params: types only from int, str, bool, float and List[...] of those.
- examples: 2 or 3, small, with a one-sentence explanation each. args_json is a JSON array of the arguments.`;

const LOOSE_INSTRUCTIONS = `${INSTRUCTIONS}

THIS PROBLEM IS DIFFERENT: the candidate's code can't be called as one function on plain values. So each part also says how to call it.
- params: the inputs of one test, as JSON values. Types: int, str, bool, float, any, List[...] and Optional[...]. "any" only where nothing else fits. Trees are level-order lists with null for a missing child, List[Optional[int]]. Linked lists are List[int]. For a class, use "operations" (List[str]) and "arguments" (List[List[any]]), one entry per call, the first being the constructor.
- function_name: the function or class the candidate must define. If there are several, the first.
- starter_python and starter_javascript: what the editor opens with. Top-level functions, not a Solution class, unless the problem itself asks for a class. Keep the original names and parameters, with type hints left out, stub bodies that load without errors ("pass"), and any given helper classes. Show TreeNode or ListNode only as a comment: the test runner provides them.
- The follow-up's starter code is added below the candidate's finished part 1 in the same file. It holds only what is new, and never declares again a class, function or constant that part 1 has. Its python, javascript and brute_python must still be complete by themselves.
- driver_python: Python defining drive(solution, args). args is the list of inputs. The candidate's names are attributes of solution, as in solution.LRUCache. It builds the real inputs, calls the candidate's code, and returns the result as JSON (lists, dicts with string keys, numbers, strings, bools, None). For in-place changes, return the changed input. To give the candidate another class, add it: PROVIDES["Node"] = Node. A read-only interface such as MountainArray is made and passed by the driver, which raises an error when its call limit is broken.
- driver_javascript: JavaScript defining function drive(args), doing exactly the same. It uses the candidate's names directly, as in new LRUCache(2), and PROVIDES.Node = Node.
- Both drivers start from these helpers, already defined. Use them:
${PYTHON_PRELUDE}
${NODE_PRELUDE}
- examples for "main": the ones in the collected text, all of them, with the same values, only rewritten into your params and return shape. expected_json is what drive returns. Where the text shows them as code with comments, turn them into operations and arguments. explanation may be empty.
- python, javascript and brute_python define whatever the starter code asks for, so the same drivers can run them. For a class, brute_python is the same class written the simplest slow way.
- check_input, random_input, large_inputs and the checker all use params. For a class, check_input also rejects unknown operations and wrong argument counts, and random_input gives 5 to 12 valid calls.
- When an answer may be random, the checker replays the operations and accepts any allowed value.
- statement: return an empty string, unless told otherwise.`;

const ML = `
MACHINE LEARNING: Python only, with numpy and torch installed (not torchtyping). Leave every javascript field an empty string, and checker_javascript null unless it's needed. Convert between lists and arrays or tensors in the driver, and round nothing the problem doesn't round: use "approx". Set torch.manual_seed where the problem does, and nowhere else. In starter code keep imports, shapes and given helper code. brute_python is an independent second implementation. large_inputs may be modest: the code has to finish within a second.
statement: the collected text without its examples, with the layout repaired. Add nothing, not even limits it leaves out. Keep the wording. Write each formula once, in plain text inside backticks (the page can't show LaTeX). Drop leftover video and figure captions, "Prerequisite" lines and diagram arrows. Tables as Markdown tables.`;

const SQL = `
SQL: the candidate writes PostgreSQL. params is exactly [{"name":"setup","type":"str"}]: the statements that make and fill the tables, one per line. The runner runs setup, then the candidate's text, and compares the rows of its last result as a list of objects by column name. function_name is "_". python holds the solution as SQL text and brute_python a second one written differently. starter_python holds the SQL the editor opens with: the original. Leave driver and javascript fields empty strings. compare is "unordered" unless the statement fixes the order. random_input builds a setup string with varied small tables, including the edge cases (nulls, ties, no match). input_rules_python: check_input(setup) returning None. large_inputs returns one setup of about 200 rows. expected_json: a list of row objects. Numbers from numeric columns are plain numbers.
If the text is a lesson that gives the whole script to complete, setup is "" and there is one example. The solution is the whole script.
statement: the collected text without its examples, with the layout repaired. Add nothing, not even limits it leaves out. Keep the wording. Turn flattened tables into Markdown tables.`;

const LESSON = `
LESSON: a beginner's exercise in Python. Leave javascript fields empty strings. function_name is "_". params is [] and there is one example with args_json "[]". The driver judges the whole program: usually return solution.printed, the text the program printed, compared exactly. solution.source is its code. Where the lesson asks for classes or functions, call them too and return a dict. expected_json is what drive returns for a right solution. starter_python is the original starter code, line breaks repaired but its deliberate mistakes kept, and it must not already be right. edge_cases_json is []. brute_python, random_input_python and large_inputs_python are not used: return empty strings. input_rules_python: check_input() returning None. Hints still help a beginner.
statement: the collected text with the layout repaired. Add nothing, not even limits it leaves out. Keep the wording, but drop mentions of a Submit button or of where things are on the page.`;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 4, timeout: 600_000 });
if (!process.env.E2B_API_KEY) throw new Error("Set E2B_API_KEY in apps/server/.env");
const runner = new E2BRunner(process.env.E2B_API_KEY, 55 * 60_000);
const spent = { input: 0, cached: 0, output: 0, sandboxMs: 0 };
const dollars = () => ((spent.input - spent.cached) * PRICE.input + spent.cached * PRICE.cached + spent.output * PRICE.output) / 1e6;

type Previous = { json: string; problem: string } | null;

async function generate<T>(schema: z.ZodType<T>, instructions: string, shown: object, previous: Previous): Promise<T> {
  const response = await openai.responses.parse({
    model: MODEL,
    instructions,
    input: [
      { role: "user", content: JSON.stringify(shown) },
      ...(previous
        ? [
            { role: "assistant" as const, content: previous.json },
            { role: "user" as const, content: `An automatic check failed: ${previous.problem}\nFind the cause, fix it, and return everything again. Write every field for someone who never saw the earlier version: don't mention it, this check, or what you changed.` },
          ]
        : []),
    ],
    text: { format: zodTextFormat(schema, "problem_material") },
    max_output_tokens: 40_000,
  });
  spent.input += response.usage?.input_tokens ?? 0;
  spent.cached += response.usage?.input_tokens_details?.cached_tokens ?? 0;
  spent.output += response.usage?.output_tokens ?? 0;
  if (!response.output_parsed) throw new Error(`the model returned nothing usable (${response.status})`);
  return response.output_parsed;
}

/** Something wrong with the material, which the model gets a chance to fix. */
class CheckFailed extends Error {}
function need(ok: unknown, problem: string): asserts ok {
  if (!ok) throw new CheckFailed(problem);
}
const short = (value: unknown) => (JSON.stringify(value) ?? "undefined").slice(0, 300);

async function run(worker: string, language: Language, code: string, functionName: string, cases: unknown[][], driver?: string) {
  const raw = await runner.run({ sessionId: worker, language, code, functionName, cases, ...(driver ? { driver } : {}), ...(heavy ? { heavy } : {}) });
  spent.sandboxMs += raw.durationMs;
  return raw;
}

async function answers(worker: string, label: string, language: Language, code: string, functionName: string, cases: unknown[][], driver?: string, maxMs?: number) {
  const raw = await run(worker, language, code, functionName, cases, driver);
  need(!raw.loadError, `${label} did not load: ${raw.loadError}`);
  if (maxMs) need(raw.durationMs / cases.length < maxMs, `${label} takes ${Math.round(raw.durationMs / cases.length)} ms each, too close to the 2 second limit`);
  return cases.map((args, i) => {
    const r = raw.results[i];
    need(r?.status === "ok", `${label} ${r?.status === "error" ? `failed (${r.error})` : "was too slow"} on ${short(args)}`);
    return r.value;
  });
}

type PartInput = Pick<StoredPart, "title" | "whatsNew" | "statement" | "params" | "functionName"> & {
  examples: { args: unknown[]; expected?: unknown; explanation?: string }[];
  starter?: StoredPart["starter"];
  driver?: StoredPart["driver"];
  /** What it can be solved in. */
  languages: Language[];
  /** For a follow-up: the finished part 1 its starter code is added to. */
  before?: StoredPart["reference"];
  /** One fixed program to write: nothing to vary, so the example is the only test. */
  fixed?: boolean;
};

/** Turns one part's material into a saved part and its hidden tests, or throws CheckFailed. */
async function checkPart(worker: string, part: PartInput, m: Material): Promise<{ part: StoredPart; tests: TestCase[] }> {
  const label = part.whatsNew ? "follow_up" : "main";
  const fn = part.functionName;
  const names = part.params.map((p) => p.name).join(", ");
  need((m.compare === "checker") === Boolean(m.checker_javascript), `${label}: checker_javascript must be given exactly when compare is "checker"`);
  need(!/\b(process|require|import|globalThis|constructor|__proto__|Function|eval)\b/.test(m.checker_javascript ?? ""), `${label}: the checker uses something it may not`);

  let edges: unknown[][];
  try {
    edges = m.edge_cases_json.map((e) => JSON.parse(e) as unknown[]);
  } catch {
    throw new CheckFailed(`${label}: an entry of edge_cases_json isn't JSON`);
  }
  const [mainLanguage] = part.languages as [Language];
  const hasJavascript = part.languages.includes("javascript");
  const solve = (what: string, language: Language, code: string, cases: unknown[][], maxMs?: number) => answers(worker, `${label}: ${what}`, language, code, fn, cases, part.driver?.[language], maxMs);
  const right = (args: unknown[], expected: unknown, actual: unknown) => isRight({ compare: m.compare, ...(m.checker_javascript ? { checker: m.checker_javascript } : {}) }, args, expected, actual);
  const failsStarter = async (cases: unknown[][], expected: unknown[]) => {
    for (const language of part.languages) {
      const starter = part.starter?.[language];
      if (starter === undefined) continue;
      const before = part.before?.[language === "javascript" ? "javascript" : "python"];
      const raw = await run(worker, language, before ? `${before}\n\n\n${starter}` : starter, fn, cases, part.driver?.[language]);
      need(part.fixed || !raw.loadError, `${label}: the ${language} starter code does not load${before ? " below the part 1 solution" : ""}: ${raw.loadError}`);
      need(cases.some((args, i) => raw.loadError || raw.results[i]?.status !== "ok" || !right(args, expected[i], raw.results[i].value)), `${label}: the ${language} starter code already passes every test`);
    }
  };
  const saved = (examples: StoredPart["examples"]): StoredPart => ({
    title: part.title,
    ...(part.whatsNew ? { whatsNew: part.whatsNew } : {}),
    statement: part.statement,
    params: part.params,
    functionName: fn,
    examples,
    compare: m.compare,
    ...(m.checker_javascript ? { checker: m.checker_javascript } : {}),
    // SQL, machine learning and lessons take no custom tests.
    ...(kind === "plain" || kind === "driver" ? { inputRules: m.input_rules_python } : {}),
    ...(part.starter ? { starter: part.starter } : {}),
    ...(part.driver ? { driver: part.driver } : {}),
    expectedApproach: m.expected_approach,
    commonMistakes: m.common_mistakes,
    hints: m.hints as [string, string, string],
    complexity: { time: m.time_complexity, space: m.space_complexity },
    reference: { python: m.python, javascript: m.javascript },
  });

  if (part.fixed) {
    const cases = part.examples.map((e) => e.args);
    const found = await solve("the solution", mainLanguage, m.python, cases);
    part.examples.forEach((e, i) => need(isRight({ compare: m.compare }, e.args, e.expected, found[i]), `${label}: the solution gives ${short(found[i])} but expected_json is ${short(e.expected)}`));
    await failsStarter(cases, found);
    const examples = part.examples.map((e, i) => ({ args: e.args, expected: found[i], ...(e.explanation ? { explanation: e.explanation } : {}) }));
    return { part: saved(examples), tests: examples.map(({ args, expected }) => ({ args, expected })) };
  }

  const inputCode = `import random\n${m.random_input_python}\n\n${m.large_inputs_python}\n\ndef make(kind):\n    if kind == "large":\n        return large_inputs()\n    return [random_input(random.Random(i)) for i in range(60)]\n`;
  const [random, large] = (await answers(worker, `${label}: input generators`, "python", inputCode, "make", [["random"], ["large"]])) as unknown[][][];
  need(Array.isArray(large) && large.length > 0 && large.length <= 3, `${label}: large_inputs must return 1 or 2 inputs`);

  const examples = part.examples.map((e) => e.args);
  const small = [...examples, ...edges, ...random!];
  const all = [...small, ...large];
  for (const args of all) {
    need(Array.isArray(args) && args.length === part.params.length, `${label}: ${short(args)} isn't one argument per parameter`);
    part.params.forEach((p, i) => {
      const wrong = ofType(p.type)(args[i]);
      need(!wrong, `${label}: ${p.name} ${wrong} in ${short(args)}`);
    });
  }
  for (const args of large) need(JSON.stringify(args).length <= MAX_TEST_CHARS, `${label}: a large input is over ${MAX_TEST_CHARS} characters`);

  const rules = await answers(worker, `${label}: check_input`, "python", m.input_rules_python, "check_input", all);
  rules.forEach((wrong, i) => need(wrong === null, `${label}: check_input(${names}) refuses ${short(all[i])}: ${short(wrong)}`));

  const python = await solve("python", mainLanguage, m.python, small);
  const javascript = hasJavascript ? await solve("javascript", "javascript", m.javascript, small) : python;
  const brute = await run(worker, mainLanguage, m.brute_python, fn, small, part.driver?.[mainLanguage]);
  await failsStarter(small, python);
  need(!brute.loadError, `${label}: brute_python did not load: ${brute.loadError}`);
  let compared = 0;
  small.forEach((args, i) => {
    const given = part.examples[i]?.expected;
    if (given !== undefined) need(right(args, given, python[i]), `${label}: python returns ${short(python[i])} for the statement's own example ${short(args)}, which says ${short(given)}`);
    need(right(args, python[i], javascript[i]), `${label}: for ${short(args)} python returns ${short(python[i])} but javascript returns ${short(javascript[i])}`);
    const slow = brute.results[i];
    if (slow?.status === "ok") {
      compared++;
      need(right(args, slow.value, python[i]), `${label}: for ${short(args)} python returns ${short(python[i])} but brute_python returns ${short(slow.value)}`);
    }
    need(python[i] === null || !right(args, python[i], null), `${label}: null is accepted as right for ${short(args)}`);
  });
  need(compared >= small.length * 0.8, `${label}: brute_python only finished ${compared} of ${small.length} small inputs`);
  const distinct = new Set(python.map(canonical));
  need(distinct.size > 1 || (!part.whatsNew && SAME_ANSWER.includes(part.functionName)), `${label}: every test has the same answer, ${short(python[0])}`);
  if (m.compare === "checker") {
    const refusals = small.filter((args, i) => python.some((other) => !right(args, python[i], other))).length;
    need(refusals > 0, `${label}: the checker accepts every answer`);
  }

  const slowAnswers: unknown[][] = [];
  for (const language of part.languages) {
    slowAnswers.push(await solve(`${language} on a large input`, language, language === "javascript" ? m.javascript : m.python, large, MAX_LARGE_MS));
  }
  large.forEach((args, i) => need(right(args, slowAnswers[0]![i], slowAnswers.at(-1)![i]), `${label}: python and javascript disagree on large input ${i + 1}`));

  const seen = new Set(examples.map(canonical));
  const tests: TestCase[] = [];
  const add = (args: unknown[], expected: unknown) => {
    const key = canonical(args);
    if (seen.has(key)) return;
    seen.add(key);
    tests.push({ args, expected });
  };
  const firstRandom = examples.length + edges.length;
  small.forEach((args, i) => {
    if (i >= examples.length && (i < firstRandom || tests.length < 14)) add(args, python[i]);
  });
  large.forEach((args, i) => add(args, slowAnswers[0]![i]));

  return {
    part: saved(part.examples.map((e, i) => ({ args: e.args, expected: e.expected === undefined ? python[i] : e.expected, ...(e.explanation ? { explanation: e.explanation } : {}) }))),
    tests,
  };
}

interface Finished {
  problem: StoredProblem;
  tests: TestCase[][];
}

/** Asks for the material and checks it, giving the model the reason and another go when a check fails. */
async function withRetries<T>(id: string, ask: (previous: Previous) => Promise<T>, check: (made: T) => Promise<Finished>): Promise<Finished> {
  let previous: Previous = null;
  for (let attempt = 1; ; attempt++) {
    const made = await ask(previous);
    try {
      return await check(made);
    } catch (error) {
      if (!(error instanceof CheckFailed) || attempt === TRIES) throw error;
      console.log(`  ${id}: try ${attempt} failed: ${error.message.slice(0, 200)}`);
      previous = { json: JSON.stringify(made), problem: error.message };
    }
  }
}

function parse(json: string, what: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    throw new CheckFailed(`${what} isn't JSON`);
  }
}

const BOTH: Language[] = ["python", "javascript"];

function fill(worker: string, source: SourceProblem): Promise<Finished> {
  const { id, ...shown } = source;
  return withRetries(
    id,
    (previous) => generate(Generated, INSTRUCTIONS, shown, previous),
    async (made) => {
      const f = made.follow_up;
      need(/^[A-Za-z_]\w*$/.test(f.function_name) && f.function_name !== source.functionName, "follow_up: function_name must be a new, plain name");
      need(f.params.length > 0 && f.params.every((p) => /^[A-Za-z_]\w*$/.test(p.name) && /^(List\[)*(int|str|float|bool)\]*$/.test(p.type)), "follow_up: params use a type that isn't allowed");
      need(f.examples.length >= 2, "follow_up: needs at least 2 examples");
      const examples = f.examples.map((e) => ({ args: parse(e.args_json, "follow_up: an example's args_json") as unknown[], explanation: e.explanation }));
      const first = await checkPart(worker, { ...source, languages: BOTH }, made.main);
      const second = await checkPart(worker, { title: f.title, whatsNew: f.whats_new, statement: f.statement, params: f.params, functionName: f.function_name, examples, languages: BOTH }, f.material);
      return {
        problem: { _id: id, title: source.title, difficulty: source.difficulty, topics: source.topics, hidden: false, parts: [first.part, second.part] },
        tests: [first.tests, second.tests],
      };
    },
  );
}

const LOOSE_TYPE = /^((List|Optional)\[)*(int|str|float|bool|any)\]*$/;

function loosePart(label: string, p: LoosePart, about: Pick<PartInput, "title" | "whatsNew" | "statement" | "before">, fixed: boolean): PartInput {
  need(/^[A-Za-z_]\w*$/.test(p.function_name), `${label}: function_name must be a plain name`);
  need(p.params.every((q) => /^[A-Za-z_]\w*$/.test(q.name) && LOOSE_TYPE.test(q.type)), `${label}: params use a type that isn't allowed`);
  need(p.examples.length > 0, `${label}: needs examples`);
  const languages: Language[] = kind === "sql" ? ["sql"] : kind === "driver" ? BOTH : ["python"];
  return {
    ...about,
    params: p.params,
    functionName: p.function_name,
    examples: p.examples.map((e) => ({ args: parse(e.args_json, `${label}: an example's args_json`) as unknown[], expected: parse(e.expected_json, `${label}: an example's expected_json`), explanation: e.explanation })),
    languages,
    starter: kind === "sql" ? { sql: p.starter_python } : { python: p.starter_python, ...(kind === "driver" ? { javascript: p.starter_javascript } : {}) },
    driver: kind === "sql" ? { sql: SQL_DRIVER } : { python: p.driver_python, ...(kind === "driver" ? { javascript: p.driver_javascript } : {}) },
    fixed,
  };
}

function fillLoose(worker: string, source: LooseProblem, wholeProgram: boolean): Promise<Finished> {
  const { id, title, difficulty, topics } = source;
  // A second part is added under the first in the same editor, which only works for functions and classes.
  const single = kind === "sql" || kind === "lesson";
  const instructions = LOOSE_INSTRUCTIONS + (kind === "ml" ? ML : kind === "sql" ? SQL : kind === "lesson" ? LESSON : "") + (single ? "\nThere is no follow-up for this problem." : "");
  const shown = { title, description: source.description, starter_code: source.starter };
  return withRetries(
    id,
    (previous) => generate<z.infer<typeof LooseMain> & { follow_up?: z.infer<typeof LooseGenerated>["follow_up"] }>(single ? LooseMain : LooseGenerated, instructions, shown, previous),
    async (made) => {
      const statement = kind === "driver" ? source.statement : made.statement.trim();
      need(statement.length > source.statement.length * 0.25, "statement: most of the collected text is missing");
      const main = loosePart("main", made.main, { title, statement }, wholeProgram);
      // Machine learning lessons often show no example, or only part of one.
      if (!wholeProgram && kind !== "ml") {
        for (const e of main.examples) {
          const invented = inventedValues(e.expected, source.description);
          need(invented.length === 0, `main: the example answer ${short(e.expected)} has values the collected text doesn't mention: ${invented.join(", ")}`);
        }
      }
      const parts = [await checkPart(worker, main, made.main.material)];
      const f = made.follow_up;
      if (f) {
        need(f.function_name !== made.main.function_name, "follow_up: function_name must be new");
        parts.push(await checkPart(worker, loosePart("follow_up", f, { title: f.title, whatsNew: f.whats_new, statement: f.statement, before: parts[0]!.part.reference }, false), f.material));
      }
      return {
        problem: { _id: id, title, difficulty, topics, hidden: false, kind: kind === "driver" ? "algorithm" : (kind as "ml" | "sql" | "lesson"), languages: main.languages, parts: parts.map((p) => p.part) },
        tests: parts.map((p) => p.tests),
      };
    },
  );
}

async function save({ problem, tests }: Finished): Promise<void> {
  // Tests first: a problem is never listed without them.
  for (const [i, part] of tests.entries()) {
    await ProblemTests.updateOne({ _id: testsId(problem._id, i) }, { $set: { tests: JSON.stringify(part) } }, { upsert: true });
  }
  const { hidden, ...rest } = problem;
  await Problem.updateOne({ _id: problem._id }, { $set: rest, $setOnInsert: { hidden } }, { upsert: true });
}

const dryRun = options["dry-run"] ?? false;
if (!dryRun) await mongoose.connect(loadConfig().MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
mkdirSync(path.join(DATA, "generated"), { recursive: true });
const fileFor = (id: string) => path.join(DATA, "generated", `${id}.json`);
const failedFile = path.join(DATA, `failed-${kind}.json`);
const failed: Record<string, string> = existsSync(failedFile) ? (JSON.parse(readFileSync(failedFile, "utf8")) as Record<string, string>) : {};
const writeFailed = () => writeFileSync(failedFile, JSON.stringify(failed, null, 2));

const ours = new Set(PROBLEMS.map((p) => p.id));
type Job = { id: string; statement?: string; fill: (worker: string) => Promise<Finished> };
const ready: Job[] = [];
for (const raw of JSON.parse(readFileSync(path.join(DATA, "problems.json"), "utf8")) as RawProblem[]) {
  if (kindOf(raw) !== kind) continue;
  if (kind === "plain") {
    const source = readProblem(raw);
    if (!("skip" in source)) ready.push({ id: source.id, statement: source.statement, fill: (worker) => fill(worker, source) });
  } else {
    const source = readLoose(raw);
    ready.push({ id: source.id, ...(kind === "driver" ? { statement: source.statement } : {}), fill: (worker) => fillLoose(worker, source, !raw.difficulty) });
  }
}
// Some titles match one of ours but are a different problem.
for (const job of ready) if (ours.has(job.id)) job.id += "-2";
if (new Set(ready.map((p) => p.id)).size < ready.length) throw new Error("Two problems have the same id");
if (options.only && !ready.some((p) => p.id === options.only)) throw new Error(`No importable problem called ${options.only}`);

// Spread across the file, so a small batch isn't all titles that start with "A".
const step = 379;
const order = ready.map((_, i) => ready[(i * step) % ready.length]!);
const old = options.only ? [] : order.filter((p) => existsSync(fileFor(p.id)));
const todo = (options.only ? ready.filter((p) => p.id === options.only) : order.filter((p) => !existsSync(fileFor(p.id)) && !failed[p.id])).slice(0, limit);
console.log(`${kind}: ${ready.length} importable, ${old.length} already made, ${todo.length} to do`);
if (!dryRun) {
  for (const p of old) {
    const finished = JSON.parse(readFileSync(fileFor(p.id), "utf8")) as Finished;
    // Pick up any later improvement in how the collected text is cleaned.
    if (p.statement) finished.problem.parts[0]!.statement = p.statement;
    await save(finished);
  }
}

const started = Date.now();
let made = 0;
const queue = [...todo];
await Promise.all(
  Array.from({ length: Math.min(WORKERS, queue.length) }, async (_, n) => {
    const worker = `import-${n % SANDBOXES}`;
    for (let source = queue.shift(); source && dollars() < budget; source = queue.shift()) {
      const at = Date.now();
      try {
        const finished = await source.fill(worker);
        finished.problem._id = source.id;
        writeFileSync(fileFor(source.id), JSON.stringify(finished));
        if (!dryRun) await save(finished);
        delete failed[source.id];
        made++;
        console.log(`ok   ${source.id} (${Math.round((Date.now() - at) / 1000)} s, ${finished.tests.map((t) => t.length).join("+")} hidden tests), $${dollars().toFixed(2)} so far`);
      } catch (error) {
        // Only a failed check is the problem's own fault. Anything else is tried again next time.
        if (error instanceof CheckFailed) {
          failed[source.id] = error.message;
          writeFailed();
        }
        console.log(`FAIL ${source.id}: ${(error as Error).message.slice(0, 300)}`);
      }
    }
  }),
);
for (let n = 0; n < SANDBOXES; n++) await runner.release(`import-${n}`);
writeFailed();
console.log(`\n${made} made, ${todo.length - made} failed or not reached in ${Math.round((Date.now() - started) / 1000)} s. OpenAI $${dollars().toFixed(2)} (${spent.input} in, ${spent.output} out). Code ran in sandboxes for ${Math.round(spent.sandboxMs / 1000)} s.`);
if (!dryRun) {
  console.log("Restart the server to show new problems.");
  await mongoose.disconnect();
}
