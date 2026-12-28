import type { Language } from "@interviewer/shared";

export interface RunRequest {
  sessionId: string;
  language: Language;
  code: string;
  functionName: string;
  /** One argument list per test case. */
  cases: unknown[][];
  /** How to call the code when it isn't one function on plain values. See prelude.ts. */
  driver?: string;
  /** Needs the image with numpy, torch and Postgres. */
  heavy?: boolean;
}

export interface RawCaseResult {
  status: "ok" | "error" | "timeout";
  value?: unknown;
  error?: string;
  stdout?: string;
}

export interface RawRunOutput {
  loadError: string | null;
  /** The whole run hit its time limit, so some cases have no result. */
  timedOut: boolean;
  results: RawCaseResult[];
  durationMs: number;
}

/** Runs untrusted code. Production uses E2B; tests use a local runner. */
export interface CodeRunner {
  readonly name: string;
  run(request: RunRequest): Promise<RawRunOutput>;
  /** Frees anything held for this session, such as its sandbox. */
  release(sessionId: string): Promise<void>;
}
