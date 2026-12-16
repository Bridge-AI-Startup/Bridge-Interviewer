import { randomBytes } from "node:crypto";
import type { Language } from "@interviewer/shared";
import { NODE_HARNESS, PYTHON_HARNESS, RESULT_MARKER_ENV } from "./harness";
import type { RawCaseResult, RawRunOutput } from "./types";

/** Whole-run limit: the per-case limit is enforced inside the harness. */
export const RUN_TIMEOUT_MS = 25_000;

export const FILES: Record<Language, { solution: string; harness: string; source: string }> = {
  python: { solution: "solution.py", harness: "harness.py", source: PYTHON_HARNESS },
  javascript: { solution: "solution.js", harness: "harness.js", source: NODE_HARNESS },
};

export function newMarker(): string {
  return `__RESULT_${randomBytes(8).toString("hex")}__`;
}

export function command(language: Language, functionName: string): string[] {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(functionName)) throw new Error("Bad function name");
  return language === "python"
    ? ["python3", "-I", "harness.py", functionName]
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
