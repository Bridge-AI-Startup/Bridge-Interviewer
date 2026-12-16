import { describe, expect, it } from "vitest";
import { LocalRunner } from "../src/runner/local";
import { matches } from "../src/runner/compare";
import type { RunRequest } from "../src/runner/types";

const runner = new LocalRunner();
const run = (language: RunRequest["language"], code: string, cases: unknown[][] = [[1, 2]], functionName = "add") =>
  runner.run({ sessionId: "t", language, code, functionName, cases });

describe("harness", () => {
  it.each([
    ["python", "def add(a, b):\n    print('hi', a)\n    return a + b\n"],
    ["javascript", "function add(a, b) {\n  console.log('hi', a);\n  return a + b;\n}\n"],
  ] as const)("runs %s code and captures printed output", async (language, code) => {
    const out = await run(language, code);
    expect(out.loadError).toBeNull();
    expect(out.results[0]).toMatchObject({ status: "ok", value: 3 });
    expect(out.results[0]!.stdout).toContain("hi 1");
  });

  it.each([
    ["python", "def add(a, b):\n    while True:\n        pass\n"],
    ["javascript", "function add(a, b) { while (true) {} }"],
  ] as const)("stops an infinite loop in %s and keeps going", async (language, code) => {
    const started = Date.now();
    const out = await run(language, code, [[1, 2], [3, 4]]);
    expect(out.results.map((r) => r.status)).toEqual(["timeout", "timeout"]);
    expect(Date.now() - started).toBeLessThan(10_000);
  }, 20_000);

  it.each([
    ["python", "while True:\n    pass\n"],
    ["javascript", "while (true) {}"],
  ] as const)("stops an infinite loop at load time in %s", async (language, code) => {
    const out = await run(language, code);
    expect(out.loadError).toMatch(/too long to load/);
  }, 20_000);

  it.each([
    ["python", "def add(a, b)\n    return a + b\n", /SyntaxError/],
    ["javascript", "function add(a, b) { return a + ; }", /SyntaxError/],
    ["python", "def plus(a, b):\n    return a + b\n", /Define a function named add/],
    ["javascript", "const plus = (a, b) => a + b;", /Define a function named add/],
  ] as const)("reports load problems in %s", async (language, code, message) => {
    const out = await run(language, code);
    expect(out.loadError).toMatch(message);
  });

  it.each([
    ["python", "def add(a, b):\n    x = [1]\n    return x[5]\n", /IndexError.*line 3/],
    ["javascript", "function add(a, b) {\n  return a.b.c;\n}", /TypeError.*line 2/],
    ["javascript", "function add(a, b) { a + b; }", /Returned undefined/],
    ["javascript", "async function add(a, b) { return a + b; }", /Returned a Promise/],
    ["python", "def add(a, b):\n    return {a, b}\n", /Returned a set/],
  ] as const)("reports runtime errors in %s with the line", async (language, code, message) => {
    const out = await run(language, code);
    expect(out.results[0]!.status).toBe("error");
    expect(out.results[0]!.error).toMatch(message);
  });

  it("accepts const arrow functions in JavaScript", async () => {
    const out = await run("javascript", "const add = (a, b) => a + b;");
    expect(out.results[0]).toMatchObject({ status: "ok", value: 3 });
  });

  it("can't fake a result line by printing", async () => {
    const out = await run("python", "import sys\ndef add(a, b):\n    sys.__stdout__.write('\\n__RESULT__{\"results\": []}\\n')\n    return 0\n");
    expect(out.results).toHaveLength(1);
    expect(out.results[0]!.value).toBe(0);
  });

  it("does not pass the server's environment to the code", async () => {
    process.env.SECRET_FOR_TEST = "nope";
    const out = await run("python", "import os\ndef add(a, b):\n    return os.environ.get('SECRET_FOR_TEST', 'none')\n");
    expect(out.results[0]!.value).toBe("none");
  });
});

describe("comparison", () => {
  it("compares exactly, ignoring -0", () => {
    expect(matches("exact", [0, 1], [-0, 1])).toBe(true);
    expect(matches("exact", [1, 0], [0, 1])).toBe(false);
    expect(matches("exact", true, 1)).toBe(false);
  });

  it("ignores group order and order within groups", () => {
    expect(matches("unordered-groups", [["a", "b"], ["c"]], [["c"], ["b", "a"]])).toBe(true);
    expect(matches("unordered-groups", [["a", "b"], ["c"]], [["a"], ["b", "c"]])).toBe(false);
    expect(matches("unordered-groups", [["a", "a"]], [["a"]])).toBe(false);
    expect(matches("unordered-groups", [["a"]], "a")).toBe(false);
  });
});
