/**
 * Fills in what data/problems/problems.json lacks (solutions, hidden tests, input rules,
 * hints, a follow-up), checks it in E2B sandboxes and saves it to the database.
 * Costs OpenAI and E2B money: try --limit first. Restart the server afterwards.
 *   npm run import:problems -w @interviewer/server -- --limit 5
 *   --only <id>   just this one, again even if it was done before
 *   --budget 50   stop starting problems once this many OpenAI dollars are spent (default 50)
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
import { isRight } from "../src/services/runs";
import { readProblem, type RawProblem, type SourceProblem } from "./problem-source";

const MODEL = "gpt-6.2-sol";
const PRICE = { input: 2, cached: 0.1, output: 10 }; // dollars per million tokens, 2026-12-28
/** Problems in progress at once. They mostly wait for OpenAI, so they share sandboxes: E2B's free plan allows 10. */
const WORKERS = 24;
const SANDBOXES = 8;
const TRIES = 3;
const MAX_TEST_CHARS = 200_000;
const MAX_LARGE_MS = 1500;
const DATA = path.resolve(import.meta.dirname, "../../../data/problems");

const { values: options } = parseArgs({ options: { limit: { type: "string" }, only: { type: "string" }, budget: { type: "string", default: "50" }, "dry-run": { type: "boolean" } } });
const limit = options.limit ? Number(options.limit) : Infinity;
if (!(limit > 0)) throw new Error("--limit needs a number above 0");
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

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 4, timeout: 600_000 });
if (!process.env.E2B_API_KEY) throw new Error("Set E2B_API_KEY in apps/server/.env");
const runner = new E2BRunner(process.env.E2B_API_KEY, 55 * 60_000);
const spent = { input: 0, cached: 0, output: 0, sandboxMs: 0 };
const dollars = () => ((spent.input - spent.cached) * PRICE.input + spent.cached * PRICE.cached + spent.output * PRICE.output) / 1e6;

async function generate(source: SourceProblem, previous: { json: string; problem: string } | null): Promise<Generated> {
  const { id: _id, ...shown } = source;
  const response = await openai.responses.parse({
    model: MODEL,
    instructions: INSTRUCTIONS,
    input: [
      { role: "user", content: JSON.stringify(shown) },
      ...(previous
        ? [
            { role: "assistant" as const, content: previous.json },
            { role: "user" as const, content: `An automatic check failed: ${previous.problem}\nFind the cause, fix it, and return everything again.` },
          ]
        : []),
    ],
    text: { format: zodTextFormat(Generated, "problem_material") },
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

async function run(worker: string, language: "python" | "javascript", code: string, functionName: string, cases: unknown[][]) {
  const raw = await runner.run({ sessionId: worker, language, code, functionName, cases });
  spent.sandboxMs += raw.durationMs;
  return raw;
}

async function answers(worker: string, label: string, language: "python" | "javascript", code: string, functionName: string, cases: unknown[][], maxMs?: number) {
  const raw = await run(worker, language, code, functionName, cases);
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

  const right = (args: unknown[], expected: unknown, actual: unknown) => isRight({ compare: m.compare, ...(m.checker_javascript ? { checker: m.checker_javascript } : {}) }, args, expected, actual);
  const python = await answers(worker, `${label}: python`, "python", m.python, fn, small);
  const javascript = await answers(worker, `${label}: javascript`, "javascript", m.javascript, fn, small);
  const brute = await run(worker, "python", m.brute_python, fn, small);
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
    need(!right(args, python[i], null), `${label}: null is accepted as right for ${short(args)}`);
  });
  need(compared >= small.length * 0.8, `${label}: brute_python only finished ${compared} of ${small.length} small inputs`);
  const distinct = new Set(python.map(canonical));
  need(distinct.size > 1, `${label}: every test has the same answer, ${short(python[0])}`);
  if (m.compare === "checker") {
    const refusals = small.filter((args, i) => python.some((other) => !right(args, python[i], other))).length;
    need(refusals > 0, `${label}: the checker accepts every answer`);
  }

  const slowAnswers: unknown[][] = [];
  for (const language of ["python", "javascript"] as const) {
    slowAnswers.push(await answers(worker, `${label}: ${language} on a large input`, language, m[language], fn, large, MAX_LARGE_MS));
  }
  large.forEach((args, i) => need(right(args, slowAnswers[0]![i], slowAnswers[1]![i]), `${label}: python and javascript disagree on large input ${i + 1}`));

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
    part: {
      title: part.title,
      ...(part.whatsNew ? { whatsNew: part.whatsNew } : {}),
      statement: part.statement,
      params: part.params,
      functionName: fn,
      examples: part.examples.map((e, i) => ({ args: e.args, expected: e.expected === undefined ? python[i] : e.expected, ...(e.explanation ? { explanation: e.explanation } : {}) })),
      compare: m.compare,
      ...(m.checker_javascript ? { checker: m.checker_javascript } : {}),
      inputRules: m.input_rules_python,
      expectedApproach: m.expected_approach,
      commonMistakes: m.common_mistakes,
      hints: m.hints as [string, string, string],
      complexity: { time: m.time_complexity, space: m.space_complexity },
      reference: { python: m.python, javascript: m.javascript },
    },
    tests,
  };
}

interface Finished {
  problem: StoredProblem;
  tests: TestCase[][];
}

async function fill(worker: string, source: SourceProblem): Promise<Finished> {
  let previous: { json: string; problem: string } | null = null;
  for (let attempt = 1; ; attempt++) {
    const made = await generate(source, previous);
    try {
      const f = made.follow_up;
      need(/^[A-Za-z_]\w*$/.test(f.function_name) && f.function_name !== source.functionName, "follow_up: function_name must be a new, plain name");
      need(f.params.length > 0 && f.params.every((p) => /^[A-Za-z_]\w*$/.test(p.name) && /^(List\[)*(int|str|float|bool)\]*$/.test(p.type)), "follow_up: params use a type that isn't allowed");
      need(f.examples.length >= 2, "follow_up: needs at least 2 examples");
      let examples;
      try {
        examples = f.examples.map((e) => ({ args: JSON.parse(e.args_json) as unknown[], explanation: e.explanation }));
      } catch {
        throw new CheckFailed("follow_up: an example's args_json isn't JSON");
      }
      const first = await checkPart(worker, source, made.main);
      const second = await checkPart(worker, { title: f.title, whatsNew: f.whats_new, statement: f.statement, params: f.params, functionName: f.function_name, examples }, f.material);
      return {
        problem: { _id: source.id, title: source.title, difficulty: source.difficulty, topics: source.topics, hidden: false, parts: [first.part, second.part] },
        tests: [first.tests, second.tests],
      };
    } catch (error) {
      if (!(error instanceof CheckFailed) || attempt === TRIES) throw error;
      console.log(`  ${source.id}: try ${attempt} failed: ${error.message.slice(0, 200)}`);
      previous = { json: JSON.stringify(made), problem: error.message };
    }
  }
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
const failedFile = path.join(DATA, "failed.json");
const failed: Record<string, string> = existsSync(failedFile) ? (JSON.parse(readFileSync(failedFile, "utf8")) as Record<string, string>) : {};
const writeFailed = () => writeFileSync(failedFile, JSON.stringify(failed, null, 2));

const ours = new Set(PROBLEMS.map((p) => p.id));
const skipped: Record<string, number> = {};
const ready: SourceProblem[] = [];
for (const raw of JSON.parse(readFileSync(path.join(DATA, "problems.json"), "utf8")) as RawProblem[]) {
  const source = readProblem(raw);
  if ("skip" in source) {
    const why = source.skip.split(":")[0]!;
    skipped[why] = (skipped[why] ?? 0) + 1;
  } else ready.push(ours.has(source.id) ? { ...source, id: `${source.id}-2` } : source);
}
if (new Set(ready.map((p) => p.id)).size < ready.length) throw new Error("Two problems have the same id");
if (options.only && !ready.some((p) => p.id === options.only)) throw new Error(`No importable problem called ${options.only}`);

// Spread across the file, so a small batch isn't all titles that start with "A".
const step = 379;
const order = ready.map((_, i) => ready[(i * step) % ready.length]!);
const old = options.only ? [] : order.filter((p) => existsSync(fileFor(p.id)));
const todo = (options.only ? ready.filter((p) => p.id === options.only) : order.filter((p) => !existsSync(fileFor(p.id)) && !failed[p.id])).slice(0, limit);
console.log(`${ready.length} importable, ${old.length} already made, ${todo.length} to do. Not yet supported:`, skipped);
if (!dryRun) for (const p of old) await save(JSON.parse(readFileSync(fileFor(p.id), "utf8")) as Finished);

const started = Date.now();
let made = 0;
const queue = [...todo];
await Promise.all(
  Array.from({ length: Math.min(WORKERS, queue.length) }, async (_, n) => {
    const worker = `import-${n % SANDBOXES}`;
    for (let source = queue.shift(); source && dollars() < budget; source = queue.shift()) {
      const at = Date.now();
      try {
        const finished = await fill(worker, source);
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
