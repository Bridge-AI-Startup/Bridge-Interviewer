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
