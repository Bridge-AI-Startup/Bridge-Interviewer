import type { CaseResult, Language, RunKind, TestRunResult } from "@interviewer/shared";
import { driverIn, expectedOutput, formatInput, formatOutput, functionNameIn, getPart, getProblem, type PartDef, type TestCase } from "../problems";
import { checkAnswer, matches } from "../runner/compare";
import type { CodeRunner } from "../runner/types";

const MAX_SHOWN = 300;
const MAX_OUTPUT = 1000;

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

export const isRight = (part: Pick<PartDef, "compare" | "places" | "checker">, args: unknown[], expected: unknown, actual: unknown) =>
  part.checker ? checkAnswer(part.checker, args, expected, actual) : matches(part.compare, expected, actual, part.places);

/**
 * The right answer for a custom test, or what's wrong with its input. A stored problem's
 * solution runs in a sandbox of its own, which candidate code never touches.
 */
export async function answerCustom(runner: CodeRunner, sessionId: string, part: PartDef, args: unknown[]): Promise<{ expected: unknown } | { wrong: string }> {
  if (!part.inputRules) return { expected: expectedOutput(part, args) };
  const id = `${sessionId}-answer`;
  const call = part.driver ? "call(solution, args)" : `solution.${part.functionName.python}(*args)`;
  try {
    const raw = await runner.run({
      sessionId: id,
      language: "python",
      code: `${part.inputRules}\n\n${part.reference.python}\n`,
      driver: `${part.driver?.python ?? "drive = None"}\ncall = drive\ndef drive(solution, args):\n    import copy\n    wrong = solution.check_input(*copy.deepcopy(args))\n    return {"wrong": wrong} if wrong else {"expected": ${call}}\n`,
      functionName: "check_input",
      ...(part.heavy ? { heavy: true } : {}),
      cases: [args],
    });
    const result = raw.results[0];
    if (result?.status === "ok") return result.value as { expected: unknown } | { wrong: string };
    if (result?.status === "timeout" || raw.timedOut) return { wrong: "That input takes too long to check. Try a smaller one." };
    throw new Error(raw.loadError ?? result?.error ?? "no result");
  } finally {
    await runner.release(id).catch(() => undefined);
  }
}

/**
 * Runs code against the tests of one part of a problem and compares the results. Example and
 * custom cases show inputs and outputs; hidden cases only say whether they passed, so the
 * hidden tests can't be read back through the results.
 */
export async function runTests(
  runner: CodeRunner,
  input: { sessionId: string; problemId: string; partIndex?: number; language: Language; code: string; kind: RunKind; custom?: TestCase },
): Promise<TestRunResult> {
  const partIndex = input.partIndex ?? 0;
  const problem = getPart(getProblem(input.problemId), partIndex);
  const withAnswer = (args: unknown[]): TestCase => ({ args, expected: expectedOutput(problem, args) });
  const examples = input.kind === "examples" || input.kind === "final" ? problem.examples.map((e) => withAnswer(e.args)) : [];
  const visible = input.custom ? [input.custom] : examples;
  const wantsHidden = input.kind === "hidden" || input.kind === "final";
  const hidden = !wantsHidden ? [] : problem.loadTests ? await problem.loadTests() : problem.tests.map(withAnswer);
  const cases = [...visible, ...hidden];

  const raw = await runner.run({
    sessionId: input.sessionId,
    language: input.language,
    code: input.code,
    functionName: functionNameIn(problem, input.language) ?? "_",
    ...(problem.driver ? { driver: driverIn(problem, input.language) } : {}),
    ...(problem.heavy ? { heavy: true } : {}),
    cases: cases.map((c) => c.args),
  });

  const results: CaseResult[] = cases.map(({ args, expected }, index) => {
    const isVisible = index < visible.length;
    const r = raw.results[index];
    let result: CaseResult;
    if (!r) {
      result = { index, status: raw.timedOut ? "timeout" : "error" };
    } else if (r.status === "ok") {
      result = { index, status: isRight(problem, args, expected, r.value) ? "passed" : "failed" };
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
