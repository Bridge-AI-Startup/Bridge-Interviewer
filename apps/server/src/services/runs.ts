import type { CaseResult, Language, RunKind, TestRunResult } from "@interviewer/shared";
import { expectedOutput, formatInput, formatOutput, getPart, getProblem } from "../problems";
import { matches } from "../runner/compare";
import type { CodeRunner } from "../runner/types";

const MAX_SHOWN = 300;
const MAX_OUTPUT = 1000;

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

/**
 * Runs code against the tests of one part of a problem and compares the results. Example and
 * custom cases show inputs and outputs; hidden cases only say whether they passed, so the
 * hidden tests can't be read back through the results.
 */
export async function runTests(
  runner: CodeRunner,
  input: { sessionId: string; problemId: string; partIndex?: number; language: Language; code: string; kind: RunKind; customArgs?: unknown[] },
): Promise<TestRunResult> {
  const partIndex = input.partIndex ?? 0;
  const problem = getPart(getProblem(input.problemId), partIndex);
  const examples = problem.examples.map((e) => e.args);
  const visible = input.kind === "examples" ? examples : input.kind === "final" ? examples : input.customArgs ? [input.customArgs] : [];
  const hidden = input.kind === "hidden" || input.kind === "final" ? problem.tests : [];
  const cases = [...visible, ...hidden];

  const raw = await runner.run({
    sessionId: input.sessionId,
    language: input.language,
    code: input.code,
    functionName: problem.functionName[input.language],
    cases,
  });

  const results: CaseResult[] = cases.map((args, index) => {
    const isVisible = index < visible.length;
    const r = raw.results[index];
    const expected = expectedOutput(problem, args);
    let result: CaseResult;
    if (!r) {
      result = { index, status: raw.timedOut ? "timeout" : "error" };
    } else if (r.status === "ok") {
      result = { index, status: matches(problem.compare, expected, r.value) ? "passed" : "failed" };
    } else {
      result = { index, status: r.status, ...(r.error ? { error: clip(r.error, 500) } : {}) };
    }
    if (isVisible) {
      result.input = clip(formatInput(problem, args, input.language), MAX_SHOWN);
      result.expected = clip(formatOutput(expected, input.language), MAX_SHOWN);
      if (r?.status === "ok") result.actual = clip(formatOutput(r.value, input.language), MAX_SHOWN);
      if (r?.stdout) result.output = clip(r.stdout, MAX_OUTPUT);
    }
    return result;
  });

  return {
    kind: input.kind,
    part: partIndex,
    passed: raw.loadError ? 0 : results.filter((r) => r.status === "passed").length,
    total: cases.length,
    loadError: raw.loadError ? clip(raw.loadError, 500) : null,
    timedOut: raw.timedOut,
    cases: raw.loadError ? [] : results,
    durationMs: raw.durationMs,
  };
}

export { describeRun } from "@interviewer/shared";
