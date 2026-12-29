/**
 * Checks every finished problem in data/problems/generated again, on this machine, with no
 * OpenAI or E2B use: that each file is complete, that it still matches the collected text, and
 * that its saved solutions give the saved answers for every example and hidden test.
 * Runs the saved code with no isolation, like the automated tests do.
 *   npm run check:problems -w @interviewer/server
 *   --only <id>    just this one
 *   --workers 6    runs at once (default 6)
 *   --kind sql     just one kind: algorithm, ml, sql or lesson
 *   --no-run       only the checks that don't run code
 *   --sql <folder>:<port>  a throwaway Postgres to run SQL problems in, instead of the one on /tmp.
 *                  Every run drops its public schema, so never point this at a database you use
 *   --out <file>   where the full report goes (default check-report.json in your temp folder)
 * SQL problems need Postgres on /tmp as "user" and psycopg2, as in the sandbox image.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import type { Language } from "@interviewer/shared";
import { PROBLEMS } from "../src/problems";
import { ofType } from "../src/problems/accepts";
import type { StoredProblem } from "../src/problems/stored";
import { COMPARES, type TestCase } from "../src/problems/types";
import { canonical } from "../src/runner/compare";
import { LocalRunner } from "../src/runner/local";
import type { RawRunOutput } from "../src/runner/types";
import { isRight } from "../src/services/runs";
import { kindOf, readLoose, readProblem, type RawProblem } from "./problem-source";

const DATA = path.resolve(import.meta.dirname, "../../../data/problems");
const { values: options } = parseArgs({ options: { only: { type: "string" }, workers: { type: "string", default: "6" }, "no-run": { type: "boolean" }, kind: { type: "string" }, sql: { type: "string" }, out: { type: "string" } } });
const out = options.out ?? path.join(tmpdir(), "check-report.json");

type Level = "error" | "warning";
interface Issue {
  id: string;
  part?: number;
  level: Level;
  check: string;
  detail: string;
}
const issues: Issue[] = [];
const short = (value: unknown, max = 240) => (JSON.stringify(value) ?? "undefined").slice(0, max);

interface Finished {
  problem: StoredProblem;
  tests: TestCase[][];
}

// ---- What the collected file says each problem should be ----
const raws = JSON.parse(readFileSync(path.join(DATA, "problems.json"), "utf8")) as RawProblem[];
const ours = new Set(PROBLEMS.map((p) => p.id));
interface Source {
  kind: string;
  raw: RawProblem;
  statement: string;
  examples?: { args: unknown[]; expected: unknown }[];
  functionName?: string;
  params?: { name: string; type: string }[];
}
const sources = new Map<string, Source>();
for (const raw of raws) {
  const kind = kindOf(raw);
  let source: Source;
  let id: string;
  if (kind === "plain") {
    const read = readProblem(raw);
    if ("skip" in read) throw new Error(`${raw.title}: plain but unreadable`);
    id = read.id;
    source = { kind, raw, statement: read.statement, examples: read.examples, functionName: read.functionName, params: read.params };
  } else {
    const read = readLoose(raw);
    id = read.id;
    source = { kind, raw, statement: read.statement };
  }
  if (ours.has(id)) id += "-2";
  if (sources.has(id)) issues.push({ id, level: "error", check: "collected", detail: "two collected problems share this id" });
  sources.set(id, source);
}

const files = readdirSync(path.join(DATA, "generated")).filter((f) => f.endsWith(".json"));
const made = new Set(files.map((f) => f.slice(0, -5)));
for (const id of sources.keys()) if (!made.has(id)) issues.push({ id, level: "error", check: "coverage", detail: "collected but has no finished file" });
for (const id of made) if (!sources.has(id)) issues.push({ id, level: "error", check: "coverage", detail: "finished file matches no collected problem" });

// ---- Checks that run nothing ----
const LEFTOVERS: [RegExp, string][] = [
  [/!\[|<img\b/i, "a picture that isn't there"],
  [/\\(text|frac|sum|cdot|times|left|right|begin|mathbb)\b|\$\$/, "LaTeX the page can't show"],
  [/\b(as shown|shown (below|above)|figure|diagram|image (below|above)|the picture)\b/i, "refers to a picture"],
  [/\bPrerequisite|\bVideo\b|\bSubmit\b/, "course leftovers"],
  [/\b(earlier|previous) (version|attempt|answer)|automatic check|check failed|as requested|I('ve| have) (fixed|changed|updated)\b/i, "the importer's retry talk"],
  [/\b(TODO|FIXME|lorem ipsum)\b/i, "placeholder text"],
];

function structure({ problem, tests }: Finished, source: Source | undefined) {
  const id = problem._id;
  const flag = (level: Level, check: string, detail: string, part?: number) => issues.push({ id, ...(part === undefined ? {} : { part }), level, check, detail });
  const kind = problem.kind ?? "algorithm";
  if (!problem.title?.trim()) flag("error", "title", "no title");
  if (source && problem.title !== source.raw.title) flag("warning", "title", `title ${short(problem.title)} differs from collected ${short(source.raw.title)}`);
  if (!["easy", "medium", "hard"].includes(problem.difficulty)) flag("error", "difficulty", `difficulty is ${short(problem.difficulty)}`);
  if (source?.raw.difficulty && source.raw.difficulty.toLowerCase() !== problem.difficulty) flag("error", "difficulty", `difficulty ${problem.difficulty} but collected says ${source.raw.difficulty}`);
  if (!Array.isArray(problem.topics) || problem.topics.length === 0) flag("warning", "topics", "no topics");
  if (problem.hidden) flag("warning", "hidden", "marked hidden");
  if (tests.length !== problem.parts.length) flag("error", "tests", `${tests.length} test lists for ${problem.parts.length} parts`);
  const single = kind === "sql" || kind === "lesson";
  if (problem.parts.length !== (single ? 1 : 2)) flag(single ? "error" : "warning", "parts", `${problem.parts.length} part(s)`);
  const names = new Set<string>();

  problem.parts.forEach((part, i) => {
    const bad = (check: string, detail: string) => flag("error", check, detail, i);
    const warn = (check: string, detail: string) => flag("warning", check, detail, i);
    const languages: Language[] = problem.languages ?? ["python", "javascript"];
    if (!part.title?.trim()) bad("title", "part has no title");
    if (!part.statement || part.statement.trim().length < 60) bad("statement", `statement is ${part.statement?.trim().length ?? 0} characters`);
    if (kind === "algorithm" && !/\*\*Constraints/.test(part.statement ?? "")) warn("statement", "no Constraints section");
    for (const [pattern, what] of LEFTOVERS) {
      const hit = pattern.exec(part.statement ?? "");
      if (hit) warn("leftover", `statement has ${what}: "…${part.statement.slice(Math.max(0, hit.index - 60), hit.index + 60).replace(/\n/g, " ")}…"`);
    }
    if (/^\s*\**Example\b/m.test(part.statement ?? "") && kind === "algorithm") warn("statement", "statement still holds an example block");
    if (i > 0 && !part.whatsNew?.trim()) bad("follow-up", "no whatsNew");
    if (!/^[A-Za-z_]\w*$/.test(part.functionName ?? "")) bad("function", `function name ${short(part.functionName)}`);
    if (names.has(part.functionName) && part.functionName !== "_") bad("function", `both parts use ${part.functionName}`);
    names.add(part.functionName);
    if (!COMPARES.includes(part.compare)) bad("compare", `compare is ${short(part.compare)}`);
    if ((part.compare === "checker") !== Boolean(part.checker)) bad("compare", "checker must be given exactly when compare is checker");
    if (!Array.isArray(part.hints) || part.hints.length !== 3 || part.hints.some((h) => !h?.trim())) bad("hints", "needs three hints");
    if (!part.expectedApproach?.trim()) bad("approach", "no expected approach");
    if (!part.commonMistakes?.length) warn("approach", "no common mistakes");
    if (!/^O\(/.test(part.complexity?.time ?? "") || !/^O\(/.test(part.complexity?.space ?? "")) warn("complexity", `complexity is ${short(part.complexity)}`);
    if (!part.reference?.python?.trim()) bad("reference", "no reference solution");
    if (languages.includes("javascript") && !part.reference?.javascript?.trim()) bad("reference", "no JavaScript reference solution");
    for (const language of languages) {
      if (kind !== "algorithm" || part.starter) {
        if (!part.starter?.[language]?.trim() && !(kind !== "algorithm" && i > 0)) warn("starter", `no ${language} starter code`);
      }
      if (part.starter && kind !== "sql" && !part.driver?.[language]?.trim()) bad("driver", `starter code but no ${language} driver`);
    }
    if ((kind === "algorithm") !== Boolean(part.inputRules)) warn("input rules", kind === "algorithm" ? "no input rules, so no custom tests" : "has input rules it shouldn't need");

    let accepts: ((value: unknown) => string | null)[] = [];
    try {
      accepts = part.params.map((p) => ofType(p.type));
    } catch (error) {
      bad("params", (error as Error).message);
    }
    if (part.params.some((p) => !/^[A-Za-z_]\w*$/.test(p.name))) bad("params", `parameter names ${short(part.params.map((p) => p.name))}`);
    if (part.params.length === 0 && kind !== "lesson") bad("params", "no parameters");

    const hidden = tests[i] ?? [];
    const minExamples = kind === "algorithm" ? 2 : 1;
    if (part.examples.length < 1) bad("examples", "no examples");
    else if (part.examples.length < minExamples) warn("examples", `only ${part.examples.length} example`);
    if (kind === "algorithm" && hidden.length < 8) warn("tests", `only ${hidden.length} hidden tests`);
    if (hidden.length === 0) bad("tests", "no hidden tests");
    const seen = new Set<string>();
    [...part.examples, ...hidden].forEach((test, n) => {
      const where = n < part.examples.length ? `example ${n + 1}` : `hidden test ${n - part.examples.length + 1}`;
      if (!Array.isArray(test.args) || test.args.length !== part.params.length) return bad("tests", `${where} has ${short(test.args, 80)} for ${part.params.length} parameters`);
      if (!("expected" in test) || test.expected === undefined) bad("tests", `${where} has no expected answer`);
      test.args.forEach((arg, a) => {
        const wrong = accepts[a]?.(arg);
        if (wrong) bad("tests", `${where}: ${part.params[a]!.name} ${wrong}`);
      });
      const key = canonical(test.args);
      if (seen.has(key) && kind === "algorithm") warn("tests", `${where} repeats an earlier input`);
      seen.add(key);
      if (test.expected !== null && isRight(part, test.args, test.expected, null)) bad("compare", `${where}: null is accepted as right`);
    });
    if (kind === "algorithm" && new Set([...part.examples, ...hidden].map((t) => canonical(t.expected))).size < 2 && part.functionName !== "stoneGame") {
      warn("tests", `every test has the same answer, ${short(hidden[0]?.expected, 60)}`);
    }
    if (part.examples.some((e) => e.explanation && /\b(earlier|previous) (version|attempt)|automatic check/i.test(e.explanation))) warn("leftover", "an example explanation has the importer's retry talk");

    // Part 1 against the collected text.
    if (i === 0 && source) {
      if (source.kind === "plain" || source.kind === "driver") {
        if (part.statement.trim() !== source.statement.trim()) warn("collected", "statement differs from the collected text");
      }
      if (source.kind === "plain") {
        if (part.functionName !== source.functionName) bad("collected", `function ${part.functionName} but the collected starter code has ${source.functionName}`);
        if (canonical(part.params) !== canonical(source.params)) bad("collected", `params ${short(part.params)} but collected ${short(source.params)}`);
        const given = new Map(source.examples!.map((e) => [canonical(e.args), e.expected]));
        if (given.size !== part.examples.length) bad("collected", `${part.examples.length} examples but the collected text has ${given.size}`);
        for (const e of part.examples) {
          const key = canonical(e.args);
          if (!given.has(key)) bad("collected", `example ${short(e.args, 100)} isn't in the collected text`);
          else if (!isRight(part, e.args, given.get(key), e.expected)) bad("collected", `example ${short(e.args, 100)} answers ${short(e.expected, 80)} but the collected text says ${short(given.get(key), 80)}`);
        }
      }
    }
  });
}

// ---- Checks that run the saved code ----
const runner = new LocalRunner(60_000);
let runs = 0;

async function execute({ problem, tests }: Finished) {
  const id = problem._id;
  const kind = problem.kind ?? "algorithm";
  const heavy = kind === "ml" || kind === "sql";
  const languages: Language[] = problem.languages ?? ["python", "javascript"];
  for (const [i, part] of problem.parts.entries()) {
    const flag = (level: Level, check: string, detail: string) => issues.push({ id, part: i, level, check, detail });
    const all = [...part.examples, ...(tests[i] ?? [])];
    const cases = all.map((t) => t.args);
    const label = (n: number) => (n < part.examples.length ? `example ${n + 1}` : `hidden test ${n - part.examples.length + 1}`);
    const run = async (language: Language, code: string, functionName = part.functionName, driver = part.driver?.[language]): Promise<RawRunOutput> => {
      runs++;
      if (language === "sql" && options.sql && driver) {
        const [folder, port] = options.sql.split(":");
        driver = driver.replace('host="/tmp"', `host=${JSON.stringify(folder)}, port=${Number(port)}`);
      }
      const request = { sessionId: id, language, code, functionName, cases, ...(driver ? { driver } : {}), ...(heavy ? { heavy } : {}) };
      let raw = await runner.run(request);
      // A busy machine can make a fast solution look slow: ask once more before believing it.
      if (raw.timedOut || raw.loadError || raw.results.some((r) => r.status === "timeout")) {
        raw = await alone(() => runner.run(request));
      }
      return raw;
    };

    for (const language of languages) {
      const code = language === "javascript" ? part.reference.javascript : part.reference.python;
      const raw = await run(language, code);
      if (raw.loadError) {
        flag("error", "reference", `${language} reference does not load: ${raw.loadError.slice(0, 300)}`);
        continue;
      }
      let wrong = 0;
      all.forEach((test, n) => {
        const r = raw.results[n];
        const what = r?.status !== "ok" ? (r?.status === "error" ? `fails (${r.error?.slice(0, 200)})` : r?.status === "timeout" ? "is too slow" : "gives no result") : isRight(part, test.args, test.expected, r.value) ? "" : `returns ${short(r.value, 120)}, saved answer ${short(test.expected, 120)}`;
        if (what && wrong++ < 3) flag("error", "reference", `${language} reference ${what} on ${label(n)} ${short(test.args, 120)}`);
      });
      if (wrong > 3) flag("error", "reference", `${language} reference is wrong on ${wrong} of ${all.length} tests in all`);
      const slowest = raw.durationMs;
      if (slowest > 8000) flag("warning", "speed", `${language} reference took ${slowest} ms for ${all.length} tests here`);

      const starter = part.starter?.[language];
      if (starter !== undefined) {
        const before = i > 0 ? problem.parts[0]!.reference[language === "javascript" ? "javascript" : "python"] : "";
        const blank = await run(language, before ? `${before}\n\n\n${starter}` : starter);
        if (blank.loadError && kind !== "lesson" && kind !== "sql") flag("error", "starter", `${language} starter code does not load: ${blank.loadError.slice(0, 200)}`);
        else if (!blank.loadError && all.every((test, n) => blank.results[n]?.status === "ok" && isRight(part, test.args, test.expected, blank.results[n]!.value))) flag("error", "starter", `${language} starter code already passes every test`);
      }
    }

    if (part.inputRules) {
      const raw = await run("python", part.inputRules, "check_input", "");
      if (raw.loadError) flag("error", "input rules", `check_input does not load: ${raw.loadError.slice(0, 200)}`);
      else {
        let refused = 0;
        all.forEach((test, n) => {
          const r = raw.results[n];
          if (r?.status === "ok" && r.value === null) return;
          if (refused++ < 2) flag("error", "input rules", `check_input ${r?.status === "ok" ? `refuses ${label(n)}: ${short(r.value, 160)}` : `${r?.status ?? "gives nothing"} on ${label(n)} ${r?.error?.slice(0, 160) ?? ""}`}`);
        });
      }
    }
  }
}

/** Second tries go one at a time. */
let last: Promise<unknown> = Promise.resolve();
function alone<T>(task: () => Promise<T>): Promise<T> {
  const next = last.then(task, task);
  last = next.catch(() => undefined);
  return next;
}

const finished = files
  .map((f) => JSON.parse(readFileSync(path.join(DATA, "generated", f), "utf8")) as Finished & { file?: string })
  .filter((f) => (!options.only || f.problem._id === options.only) && (!options.kind || (f.problem.kind ?? "algorithm") === options.kind));
for (const f of finished) {
  if (!made.has(f.problem._id)) issues.push({ id: f.problem._id, level: "error", check: "coverage", detail: "file name and id differ" });
  structure(f, sources.get(f.problem._id));
}
console.log(`${finished.length} problems read, ${issues.filter((i) => i.level === "error").length} errors and ${issues.filter((i) => i.level === "warning").length} warnings before running anything`);

const failedToRun: string[] = [];
if (!options["no-run"]) {
  const queue = [...finished];
  const started = Date.now();
  let done = 0;
  await Promise.all(
    Array.from({ length: Number(options.workers) }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        try {
          await execute(next);
        } catch (error) {
          failedToRun.push(next.problem._id);
          issues.push({ id: next.problem._id, level: "error", check: "run", detail: `could not be run: ${(error as Error).message.slice(0, 200)}` });
        }
        if (++done % 50 === 0) console.log(`  ${done} of ${finished.length} run, ${issues.filter((i) => i.level === "error").length} errors so far, ${Math.round((Date.now() - started) / 1000)} s`);
      }
    }),
  );
  console.log(`${runs} runs in ${Math.round((Date.now() - started) / 1000)} s`);
}

const withErrors = new Set(issues.filter((i) => i.level === "error").map((i) => i.id));
const byCheck: Record<string, number> = {};
for (const i of issues) byCheck[`${i.level}: ${i.check}`] = (byCheck[`${i.level}: ${i.check}`] ?? 0) + 1;
writeFileSync(out, JSON.stringify({ checked: finished.length, ran: !options["no-run"], problemsWithErrors: [...withErrors].sort(), byCheck, issues }, null, 1));
console.log(`\n${finished.length} problems checked. ${withErrors.size} have errors.`);
console.log(byCheck);
for (const i of issues.filter((x) => x.level === "error").slice(0, options.only ? 200 : 40)) console.log(`ERROR ${i.id}${i.part === undefined ? "" : `:${i.part}`} [${i.check}] ${i.detail}`);
if (options.only) for (const i of issues.filter((x) => x.level === "warning")) console.log(`warn  ${i.id}${i.part === undefined ? "" : `:${i.part}`} [${i.check}] ${i.detail}`);
console.log(`Full report: ${out}`);
