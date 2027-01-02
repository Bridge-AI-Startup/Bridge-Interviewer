/**
 * Writes Java and C++ starter code into the finished problems in data/problems/generated. Free, and
 * safe to run again. Load them into a database afterwards with load:problems.
 *   npm run add:typed -w @interviewer/server            write the starters
 *   npm run add:typed -w @interviewer/server -- --check also compile each one and run it on every test
 *
 * --check needs javac and g++ on this machine. It gives each starter a body that returns nothing
 * useful and runs it on the examples and hidden tests: every input must fit the starter's types.
 * It can't show that a problem is solvable in the language; only a real solution does that.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { StoredProblem } from "../src/problems/stored";
import { addTypedStarters, typedStarter, withEmptyAnswer } from "../src/problems/typed";
import type { TestCase } from "../src/problems/types";
import { LocalRunner } from "../src/runner/local";

const folder = path.resolve(import.meta.dirname, "../../../data/problems/generated");
const check = process.argv.includes("--check");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const files = readdirSync(folder).filter((f) => f.endsWith(".json") && (!only || only.includes(f.slice(0, -5))));

const reasons = new Map<string, number>();
const jobs: { id: string; part: number; language: "java" | "cpp"; code: string; functionName: string; driver?: string; cases: unknown[][] }[] = [];
let ready = 0;
let algorithms = 0;

for (const file of files) {
  const finished = JSON.parse(readFileSync(path.join(folder, file), "utf8")) as { problem: StoredProblem; tests: TestCase[][] };
  const before = JSON.stringify(finished);
  const why = addTypedStarters(finished);
  if ((finished.problem.kind ?? "algorithm") === "algorithm") {
    algorithms++;
    if (why) reasons.set(why, (reasons.get(why) ?? 0) + 1);
    else ready++;
  }
  const after = JSON.stringify(finished);
  if (after !== before) writeFileSync(path.join(folder, file), after);
  if (!check || why) continue;
  finished.problem.parts.forEach((part, i) => {
    const typed = typedStarter(part, finished.tests[i] ?? []);
    if ("unsupported" in typed) return;
    const cases = [...part.examples, ...(finished.tests[i] ?? [])].map((c) => c.args);
    for (const language of ["java", "cpp"] as const) {
      jobs.push({ id: finished.problem._id, part: i, language, code: withEmptyAnswer(typed.starter[language], language, typed.signature), functionName: part.functionName, ...(typed.driver ? { driver: typed.driver } : {}), cases });
    }
  });
}

console.log(`${ready} of ${algorithms} algorithm problems have Java and C++ starters.`);
for (const [why, count] of [...reasons].sort((a, b) => b[1] - a[1])) console.log(`  ${count} left out: ${why}`);

if (check) {
  const runner = new LocalRunner(120_000);
  const bad: string[] = [];
  let done = 0;
  const worker = async () => {
    for (let job = jobs.pop(); job; job = jobs.pop()) {
      const label = `${job.id} part ${job.part + 1} ${job.language}`;
      const out = await runner.run({ sessionId: "typed", language: job.language, code: job.code, functionName: job.functionName, ...(job.driver ? { driver: job.driver } : {}), cases: job.cases });
      const wrong = out.loadError ?? (out.results.length !== job.cases.length ? `${out.results.length} results for ${job.cases.length} tests` : out.results.find((r) => r.status !== "ok")?.error);
      if (wrong !== undefined && wrong !== null) bad.push(`${label}: ${String(wrong).slice(0, 300)}`);
      else if (out.results.some((r) => r.status !== "ok")) bad.push(`${label}: a test timed out`);
      if (++done % 200 === 0) console.log(`checked ${done}, ${bad.length} wrong`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`${done} starters compiled and run; ${bad.length} wrong.`);
  for (const line of bad.sort()) console.log(`  ${line}`);
  if (bad.length) process.exitCode = 1;
}
