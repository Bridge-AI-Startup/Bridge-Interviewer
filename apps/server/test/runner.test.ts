import { execFileSync } from "node:child_process";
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

  it("runs TypeScript with types, interfaces and generics", async () => {
    const code = `interface Pair<T> {
  left: T;
  right: T;
}

type Total = number;

function sum<T extends number>(pair: Pair<T>): Total {
  return pair.left + pair.right;
}

function add(a: number, b: number): number {
  const seen: Map<string, number[]> = new Map();
  seen.set("a", [a as number]);
  console.log("hi", a);
  return sum({ left: seen.get("a")![0]!, right: b });
}
`;
    const out = await run("typescript", code);
    expect(out.loadError).toBeNull();
    expect(out.results[0]).toMatchObject({ status: "ok", value: 3 });
    expect(out.results[0]!.stdout).toContain("hi 1");
  });

  it("keeps TypeScript line numbers in errors", async () => {
    const code = "interface Box {\n  value: number;\n}\n\nfunction add(a: number, b: number): number {\n  const box = undefined as unknown as Box;\n  return box.value + a + b;\n}\n";
    const out = await run("typescript", code);
    expect(out.results[0]!.status).toBe("error");
    expect(out.results[0]!.error).toMatch(/TypeError.*line 7/);
  });

  it("runs TypeScript classes and enums", async () => {
    const code = "enum Sign { Plus = 1, Minus = -1 }\nclass Adder {\n  constructor(private readonly sign: Sign) {}\n  add(a: number, b: number): number { return a + this.sign * b; }\n}\nconst add = (a: number, b: number): number => new Adder(Sign.Plus).add(a, b);\n";
    const out = await run("typescript", code);
    expect(out.results[0]).toMatchObject({ status: "ok", value: 3 });
  });

  it("reports a TypeScript syntax error and a missing function", async () => {
    expect((await run("typescript", "function add(a: number, b: number): number { return a + ; }")).loadError).toMatch(/SyntaxError/);
    expect((await run("typescript", "const plus = (a: number, b: number) => a + b;")).loadError).toMatch(/Define a function named add/);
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

const has = (tool: string) => {
  try {
    execFileSync(tool, ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
const compiled = has("javac") && has("g++");

// Java and C++ need their compilers on this machine; the sandbox image has them.
describe.skipIf(!compiled)("compiled languages", () => {
  const add = {
    java: "class Solution {\n    public int add(int a, int b) {\n        System.out.println(\"hi \" + a);\n        return a + b;\n    }\n}\n",
    cpp: "int add(int a, int b) {\n    cout << \"hi \" << a << endl;\n    return a + b;\n}\n",
  };
  it.each(["java", "cpp"] as const)("runs %s code and captures printed output", async (language) => {
    const out = await run(language, add[language], [[1, 2], [5, 6]]);
    expect(out.loadError).toBeNull();
    expect(out.results).toMatchObject([{ status: "ok", value: 3, stdout: "hi 1\n" }, { status: "ok", value: 11, stdout: "hi 5\n" }]);
  }, 30_000);

  it.each([
    ["java", "class Solution {\n    public int add(int a, int b) {\n        return a + c;\n    }\n}\n", /line 3: error: cannot find symbol/],
    ["cpp", "int add(int a, int b) {\n    return a + c;\n}\n", /line 2: error/],
    ["java", "class Solution {\n    public int plus(int a, int b) { return a + b; }\n}\n", /Define a method named add/],
    ["cpp", "int plus2(int a, int b) { return a + b; }\n", /Define a function named add/],
  ] as const)("reports a %s compile error with the candidate's line", async (language, code, message) => {
    expect((await run(language, code)).loadError).toMatch(message);
  }, 30_000);

  it.each([
    ["java", "class Solution {\n    public int add(int a, int b) {\n        if (a == 3) while (true) {}\n        return a + b;\n    }\n}\n"],
    ["cpp", "int add(int a, int b) {\n    if (a == 3) while (true) {}\n    return a + b;\n}\n"],
  ] as const)("stops a %s test that never ends and keeps the results before it", async (language, code) => {
    const out = await run(language, code, [[1, 2], [3, 4], [5, 6]]);
    expect(out.results.map((r) => r.status)).toEqual(["ok", "timeout", "error"]);
    expect(out.results[2]!.error).toMatch(/Not run/);
  }, 30_000);

  it.each([
    ["java", "class Solution {\n    public int add(int a, int b) {\n        int[] x = new int[1];\n        return x[a + b];\n    }\n}\n", /ArrayIndexOutOfBoundsException.*line 4/],
    ["cpp", "int add(int a, int b) {\n    vector<int> v(1);\n    return v.at(a + b);\n}\n", /Exception/],
  ] as const)("reports a %s error while running", async (language, code, message) => {
    const out = await run(language, code);
    expect(out.results[0]).toMatchObject({ status: "error" });
    expect(out.results[0]!.error).toMatch(message);
  }, 30_000);

  it.each([
    ["java", "class Solution {\n    public TreeNode flip(TreeNode root, ListNode head, List<List<String>> words, long big, double half, boolean yes) {\n        if (root == null) return null;\n        TreeNode left = flip(root.left, head, words, big, half, yes);\n        root.left = flip(root.right, head, words, big, half, yes);\n        root.right = left;\n        return root;\n    }\n}\n"],
    ["cpp", "TreeNode* flip(TreeNode* root, ListNode* head, vector<vector<string>>& words, long long big, double half, bool yes) {\n    if (!root) return nullptr;\n    swap(root->left, root->right);\n    flip(root->left, head, words, big, half, yes);\n    flip(root->right, head, words, big, half, yes);\n    return root;\n}\n"],
  ] as const)("reads every kind of input in %s, and a tree back", async (language, code) => {
    const out = await run(language, code, [[[1, 2, 3, null, 4], [1, 2], [["a"], []], 5000000000, 0.5, true], [[], [], [], 1, 2, false]], "flip");
    expect(out.results).toMatchObject([{ status: "ok", value: [1, 3, 2, null, null, 4] }, { status: "ok", value: [] }]);
  }, 30_000);

  it.each([
    ["java", "class Solution {\n    public void order(int[] nums, int[][] grid) {\n        Arrays.sort(grid[0]);\n    }\n}\n"],
    ["cpp", "void order(vector<int>& nums, vector<vector<int>>& grid) {\n    sort(grid[0].begin(), grid[0].end());\n}\n"],
  ] as const)("reads the answer from an argument when %s returns nothing", async (language, code) => {
    const out = await runner.run({ sessionId: "t", language, code, functionName: "order", driver: '{"returnsArg":1}', cases: [[[9], [[3, 1, 2]]]] });
    expect(out.results[0]).toMatchObject({ status: "ok", value: [[1, 2, 3]] });
  }, 30_000);

  it("says which type doesn't fit when a Java parameter is too small", async () => {
    const out = await run("java", "class Solution {\n    public long add(int a, int b) { return a; }\n}\n", [[5000000000, 1]]);
    expect(out.results[0]!.error).toMatch(/too large for an int/);
  }, 30_000);

  it("lets a C++ function share a name with the standard library", async () => {
    const out = await runner.run({ sessionId: "t", language: "cpp", code: "void rotate(vector<int>& nums) {\n    reverse(nums.begin(), nums.end());\n}\n", functionName: "rotate", cases: [[[1, 2, 3]]] });
    expect(out.results[0]).toMatchObject({ status: "ok", value: [3, 2, 1] });
  }, 30_000);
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
