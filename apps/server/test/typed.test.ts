import { addStarter } from "@interviewer/shared";
import { describe, expect, it } from "vitest";
import type { StoredPart } from "../src/problems/stored";
import { addTypedStarters, typedStarter } from "../src/problems/typed";

const part = (over: Partial<StoredPart>): StoredPart => ({
  title: "T",
  statement: "",
  params: [{ name: "nums", type: "List[int]" }],
  functionName: "solve",
  examples: [{ args: [[1, 2]], expected: 3 }],
  compare: "exact",
  expectedApproach: "",
  commonMistakes: [],
  hints: ["", "", ""],
  complexity: { time: "", space: "" },
  reference: { python: "", javascript: "" },
  ...over,
});
const starters = (over: Partial<StoredPart>, tests: { args: unknown[]; expected: unknown }[] = []) => {
  const typed = typedStarter(part(over), tests);
  if ("unsupported" in typed) throw new Error(typed.unsupported);
  return typed;
};

describe("typed starters", () => {
  it("writes a plain function's types from its tests", () => {
    const { starter } = starters({ params: [{ name: "nums", type: "List[int]" }, { name: "word", type: "str" }], examples: [{ args: [[1, 2], "a"], expected: [true] }] });
    expect(starter.java).toContain("public boolean[] solve(int[] nums, String word) {");
    expect(starter.cpp).toContain("vector<bool> solve(vector<int>& nums, string word) {");
  });

  it("widens to long and double where any test needs it", () => {
    const { starter } = starters({ examples: [{ args: [[1]], expected: 1 }] }, [{ args: [[5000000000]], expected: 0.5 }]);
    expect(starter.java).toContain("public double solve(long[] nums)");
    expect(starter.cpp).toContain("double solve(vector<long long>& nums)");
  });

  it("returns lists for rows of different lengths and arrays for a grid", () => {
    expect(starters({ examples: [{ args: [[1]], expected: [[1], [1, 2]] }] }).starter.java).toContain("public List<List<Integer>> solve(");
    expect(starters({ examples: [{ args: [[1]], expected: [[1, 2], [3, 4]] }] }).starter.java).toContain("public int[][] solve(");
    expect(starters({ examples: [{ args: [[1]], expected: ["a"] }] }).starter.java).toContain("public List<String> solve(");
  });

  it("uses the parameter's written type where every test has an empty list", () => {
    expect(starters({ params: [{ name: "words", type: "List[str]" }], examples: [{ args: [[]], expected: 0 }] }).starter.java).toContain("String[] words");
  });

  it("reads trees, lists and in-place answers from the JavaScript driver", () => {
    const tree = starters({
      params: [{ name: "values", type: "List[Optional[int]]" }, { name: "k", type: "int" }],
      examples: [{ args: [[1, null, 2], 1], expected: [1] }],
      starter: { javascript: "function solve(root, k) {\n}" },
      driver: { javascript: "function drive(args) {\n  const [values, k] = args;\n  return fromTree(solve(toTree(values), k));\n}" },
    });
    expect(tree.starter.java).toContain("public TreeNode solve(TreeNode root, int k)");
    expect(tree.starter.cpp).toContain("TreeNode* solve(TreeNode* root, int k)");
    expect(tree.starter.cpp).toContain("struct TreeNode");

    const inPlace = starters({
      params: [{ name: "k", type: "int" }, { name: "grid", type: "List[List[int]]" }],
      examples: [{ args: [1, [[1]]], expected: [[1]] }],
      driver: { javascript: "function drive(args) {\n  const grid = args[1].map(row => row.slice());\n  solve(args[0], grid);\n  return grid;\n}" },
    });
    expect(inPlace.starter.java).toContain("public void solve(int k, int[][] grid)");
    expect(inPlace.driver).toBe('{"returnsArg":1}');
  });

  it("leaves out what it can't type", () => {
    expect(typedStarter(part({ examples: [{ args: [[1, null]], expected: 1 }] }), [])).toEqual({ unsupported: "a value can be null" });
    expect(typedStarter(part({ driver: { javascript: "function drive(args) {\n  const c = new Cache(args[0]);\n  return c.get(1);\n}" } }), [])).toHaveProperty("unsupported");
  });

  it("adds starters to a problem only when every part has them", () => {
    const good = { problem: { parts: [part({}), part({ functionName: "two" })] }, tests: [[], []] };
    expect(addTypedStarters(good)).toBeNull();
    expect(good.problem.parts[1]!.starter?.cpp).toContain("int two(vector<int>& nums)");
    const mixed = { problem: { parts: [part({ starter: { java: "old" } }), part({ examples: [{ args: [[null]], expected: 1 }] })] }, tests: [[], []] };
    expect(addTypedStarters(mixed)).toBe("a value can be null");
    expect(mixed.problem.parts[0]!.starter?.java).toBeUndefined();
  });

  it("puts a Java follow-up's method inside the class already written", () => {
    const code = "class Solution {\n    public int one(int a) {\n        return a;\n    }\n}\n";
    const next = "class Solution {\n    public int two(int a) {\n        \n    }\n}\n";
    const joined = addStarter("java", code, next);
    expect(joined.match(/class Solution/g)).toHaveLength(1);
    expect(joined).toMatch(/return a;\n {4}}\n\n {4}public int two\(int a\) {\n {8}\n {4}}\n}\n$/);
    expect(addStarter("cpp", "int one() {}\n", "int two() {}\n")).toBe("int one() {}\n\n\nint two() {}\n");
  });
});
