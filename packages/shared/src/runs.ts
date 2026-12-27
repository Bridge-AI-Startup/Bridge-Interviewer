/** "custom" is one test the candidate wrote, checked against our own solution. It never counts as passing a part. */
export type RunKind = "examples" | "hidden" | "final" | "custom";
/** The most a custom test's inputs may add up to, in characters. */
export const MAX_CUSTOM_INPUT = 2000;
export type CaseStatus = "passed" | "failed" | "error" | "timeout";

export interface CaseResult {
  index: number;
  status: CaseStatus;
  /** Only for examples and custom tests, which the person can already see. */
  input?: string;
  expected?: string;
  actual?: string;
  error?: string;
  /** What their code printed, truncated. */
  output?: string;
}

export interface TestRunResult {
  kind: RunKind;
  /** Which part's tests ran: 0 for the problem itself, 1 for its first follow-up. */
  part?: number;
  passed: number;
  total: number;
  /** Set when the code could not load at all, for example a syntax error. */
  loadError: string | null;
  timedOut: boolean;
  cases: CaseResult[];
  durationMs: number;
}

/** A short, factual line about a run, for the evidence log and the interviewer. */
export function describeRun(run: TestRunResult): string {
  const kind = run.kind === "examples" ? "example tests" : run.kind === "hidden" ? "hidden tests" : run.kind === "custom" ? "custom test" : "final tests";
  const label = run.part ? `part ${run.part + 1} ${kind}` : kind;
  if (run.loadError) return `Ran ${label}: the code did not load (${run.loadError}).`;
  const own = run.kind === "custom" ? run.cases[0] : undefined;
  if (own) {
    const outcome = own.status === "passed" ? "passed" : own.status === "failed" ? `wrong answer, returned ${own.actual}` : own.status === "timeout" ? "too slow" : `error: ${own.error ?? "unknown"}`;
    return `Ran ${label} with ${own.input}, where the right answer is ${own.expected}: ${outcome}.`;
  }
  const failed = run.cases.filter((c) => c.status !== "passed");
  const kinds = [...new Set(failed.map((c) => c.status))];
  const firstError = failed.find((c) => c.error)?.error;
  return [
    `Ran ${label}: ${run.passed} of ${run.total} passed.`,
    kinds.length ? `Problems: ${kinds.join(", ")}.` : "",
    firstError ? `First error: ${firstError}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
