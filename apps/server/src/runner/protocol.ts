import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { COMPILED_LANGUAGES, contentLanguage, type Language } from "@interviewer/shared";
import tsBlankSpace from "ts-blank-space";
import ts from "typescript";
import { MAX_CAPTURED_OUTPUT, NODE_HARNESS, PER_CASE_TIMEOUT_SECONDS, PYTHON_HARNESS, RESULT_MARKER_ENV } from "./harness";
import { NODE_PRELUDE, PYTHON_PRELUDE } from "./prelude";
import type { RawCaseResult, RawRunOutput, RunRequest } from "./types";

/** Whole-run limit: the per-case limit is enforced inside the harness. */
export const RUN_TIMEOUT_MS = 25_000;

const NODE_FILES = { solution: "solution.js", harness: "harness.js", source: NODE_HARNESS, driver: "driver.js", prelude: NODE_PRELUDE };

/** Python, JavaScript and SQL: a harness loads the code as it is. */
export const FILES: Partial<Record<Language, { solution: string; harness: string; source: string; driver: string; prelude: string }>> = {
  python: { solution: "solution.py", harness: "harness.py", source: PYTHON_HARNESS, driver: "driver.py", prelude: PYTHON_PRELUDE },
  javascript: NODE_FILES,
  typescript: NODE_FILES,
  sql: { solution: "solution.sql", harness: "harness.py", source: PYTHON_HARNESS, driver: "driver.py", prelude: "" },
};

const compiledFile = (name: string) => readFileSync(path.join(import.meta.dirname, "compiled", name), "utf8");
const COMPILE_ERROR = { name: "compile_error.py", data: compiledFile("compile_error.py") };
const JAVA_FILES = ["Harness.java", "TreeNode.java", "ListNode.java"].map((name) => ({ name, data: compiledFile(name) }));
const CPP_FILES = ["bridge.h", "bridge_run.h"].map((name) => ({ name, data: compiledFile(name) }));
/** On the first line, so line numbers in errors stay the candidate's. */
const JAVA_IMPORTS = "import java.util.*;import java.util.function.*;import java.util.stream.*;import java.math.*; ";

/**
 * TypeScript as the JavaScript it runs as. Types are swapped for spaces, so line numbers in
 * errors stay true. The few features that make code of their own (enums, namespaces,
 * constructor parameter properties) are compiled instead, which can move lines.
 */
export function withoutTypes(code: string): string {
  let needsCompiling = false;
  const plain = tsBlankSpace(code, () => {
    needsCompiling = true;
  });
  if (!needsCompiling) return plain;
  return ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, removeComments: false } }).outputText;
}

function checkName(functionName: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(functionName)) throw new Error("Bad function name");
  return functionName;
}

/** Java and C++ carry no driver code: only which argument holds the answer when the function returns nothing. */
function returnsArg(driver: string | undefined): number {
  if (!driver) return 0;
  const index = (JSON.parse(driver) as { returnsArg?: unknown }).returnsArg;
  return Number.isInteger(index) ? (index as number) : 0;
}

/** Compiles, reports a failed compile as the load error, then runs the harness. */
function compiledRun({ language, functionName, driver, cases }: RunRequest): { name: string; data: string }[] {
  const name = checkName(functionName);
  const limits = `${returnsArg(driver)} ${PER_CASE_TIMEOUT_SECONDS * 1000} ${MAX_CAPTURED_OUTPUT}`;
  const failed = `{ python3 compile_error.py ${language} ${name}; exit 0; }`;
  const shared = [COMPILE_ERROR, { name: "cases.json", data: JSON.stringify(cases) }];
  if (language === "java") {
    return [
      ...shared,
      ...JAVA_FILES,
      {
        name: "run.sh",
        data: `rm -rf out && mkdir out && javac -nowarn -Xlint:none -encoding UTF-8 -d out Solution.java Harness.java TreeNode.java ListNode.java 2> compile.txt || ${failed}\nexec java -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xmx512m -cp out Harness ${name} ${limits}\n`,
      },
    ];
  }
  return [
    ...shared,
    ...CPP_FILES,
    { name: "main.cpp", data: `#include "bridge.h"\n#include "solution.cpp"\n#include "bridge_run.h"\nint main(int argc, char **argv) { return bridge_::run(argc, argv, &::${name}, "${name}"); }\n` },
    {
      name: "run.sh",
      data: `rm -f solution && g++ -std=gnu++20 -O1 -w -pthread -D_GLIBCXX_ASSERTIONS -o solution main.cpp 2> compile.txt || ${failed}\nexec ./solution ${limits}\n`,
    },
  ];
}

/** Everything a run needs in its folder. */
export function runFiles(request: RunRequest): { name: string; data: string }[] {
  if (request.language === "java") return [{ name: "Solution.java", data: JAVA_IMPORTS + request.code }, ...compiledRun(request)];
  if (request.language === "cpp") return [{ name: "solution.cpp", data: request.code }, ...compiledRun(request)];
  const files = FILES[request.language]!;
  return [
    { name: files.solution, data: request.language === "typescript" ? withoutTypes(request.code) : request.code },
    { name: files.harness, data: files.source },
    { name: files.driver, data: request.driver ? `${files.prelude}\n${request.driver}` : "" },
    { name: "cases.json", data: JSON.stringify(request.cases) },
  ];
}

export function newMarker(): string {
  return `__RESULT_${randomBytes(8).toString("hex")}__`;
}

export function command({ language, functionName, heavy }: Pick<RunRequest, "language" | "functionName" | "heavy">): string[] {
  checkName(functionName);
  if (COMPILED_LANGUAGES.includes(language)) return ["sh", "run.sh"];
  return contentLanguage(language) !== "javascript"
    ? ["python3", "-I", "harness.py", functionName, FILES[language]!.solution, ...(heavy ? ["heavy"] : [])]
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
