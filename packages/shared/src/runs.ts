export type RunKind = "examples" | "hidden" | "final";
export type CaseStatus = "passed" | "failed" | "error" | "timeout";

export interface CaseResult {
  index: number;
  status: CaseStatus;
  /** Only for examples, which the person can already see. */
  input?: string;
  expected?: string;
  actual?: string;
  error?: string;
  /** What their code printed, truncated. */
  output?: string;
}

export interface TestRunResult {
  kind: RunKind;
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
  const label = run.kind === "examples" ? "example tests" : run.kind === "hidden" ? "hidden tests" : "final tests";
  if (run.loadError) return `Ran ${label}: the code did not load (${run.loadError}).`;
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
