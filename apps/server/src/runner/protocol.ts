import { randomBytes } from "node:crypto";
import type { Language } from "@interviewer/shared";
import { NODE_HARNESS, PYTHON_HARNESS, RESULT_MARKER_ENV } from "./harness";
import { NODE_PRELUDE, PYTHON_PRELUDE } from "./prelude";
import type { RawCaseResult, RawRunOutput, RunRequest } from "./types";

/** Whole-run limit: the per-case limit is enforced inside the harness. */
export const RUN_TIMEOUT_MS = 25_000;

export const FILES: Record<Language, { solution: string; harness: string; source: string; driver: string; prelude: string }> = {
  python: { solution: "solution.py", harness: "harness.py", source: PYTHON_HARNESS, driver: "driver.py", prelude: PYTHON_PRELUDE },
  javascript: { solution: "solution.js", harness: "harness.js", source: NODE_HARNESS, driver: "driver.js", prelude: NODE_PRELUDE },
  sql: { solution: "solution.sql", harness: "harness.py", source: PYTHON_HARNESS, driver: "driver.py", prelude: "" },
};

/** Everything a run needs in its folder. */
export function runFiles(request: RunRequest): { name: string; data: string }[] {
  const files = FILES[request.language];
  return [
    { name: files.solution, data: request.code },
    { name: files.harness, data: files.source },
    { name: files.driver, data: request.driver ? `${files.prelude}\n${request.driver}` : "" },
    { name: "cases.json", data: JSON.stringify(request.cases) },
  ];
}

export function newMarker(): string {
  return `__RESULT_${randomBytes(8).toString("hex")}__`;
}

export function command({ language, functionName, heavy }: Pick<RunRequest, "language" | "functionName" | "heavy">): string[] {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(functionName)) throw new Error("Bad function name");
  return language !== "javascript"
    ? ["python3", "-I", "harness.py", functionName, FILES[language].solution, ...(heavy ? ["heavy"] : [])]
    : ["node", "--max-old-space-size=256", "--stack-size=4000", "harness.js", functionName];
}

export { RESULT_MARKER_ENV };

/** Reads the harness output. The last marker line wins. */
export function parseOutput(stdout: string, marker: string, durationMs: number, timedOut: boolean): RawRunOutput {
  const line = stdout
    .split("\n")
    .reverse()
    .find((l) => l.startsWith(marker));
  if (!line) {
    return {
      loadError: timedOut ? null : "Your code stopped the test runner. Did it exit or run out of memory?",
      timedOut,
      results: [],
      durationMs,
    };
  }
  try {
    const payload = JSON.parse(line.slice(marker.length)) as { loadError?: string; results?: RawCaseResult[] };
    return {
      loadError: payload.loadError ?? null,
      timedOut,
      results: Array.isArray(payload.results) ? payload.results : [],
      durationMs,
    };
  } catch {
    return { loadError: "The test runner returned output it couldn't read.", timedOut, results: [], durationMs };
  }
}
