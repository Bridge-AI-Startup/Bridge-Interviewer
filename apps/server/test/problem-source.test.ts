import { describe, expect, it } from "vitest";
import { readExample, readProblem, type RawProblem } from "../scripts/problem-source";

// Made up for this test. Imported text must never appear in the repo.
const raw: RawProblem = {
  title: "Halve It, Twice!",
  difficulty: "Easy",
  description_markdown: "Halve each of `nums`.\n\n**Example 1:**\n\n```\nInput: nums = [4]\n```\n\n**Constraints:**\n\n- `1 <= n`",
  examples: [
    { input_output: 'Input: nums = [4,\n8], mode = "a, nums = 1"\n\nOutput: [2,4]', explanation: "Half." },
    { input_output: "#\n# #" },
  ],
  topics: ["Math"],
  language: "Python",
  starter_code: "class Solution:\n    # def old(self): pass\n    def halveIt(self, nums: List[int], mode: \nstr) -\n> List[int]:\n        ",
};

describe("reading the collected problems", () => {
  it("rejoins broken starter code and lifts examples out of the statement", () => {
    expect(readProblem(raw)).toEqual({
      id: "halve-it-twice",
      title: "Halve It, Twice!",
      difficulty: "easy",
      topics: ["Math"],
      statement: "Halve each of `nums`.\n\n**Constraints:**\n\n- `1 <= n`",
      functionName: "halveIt",
      params: [{ name: "nums", type: "List[int]" }, { name: "mode", type: "str" }],
      returns: "List[int]",
      examples: [{ args: [[4, 8], "a, nums = 1"], expected: [2, 4], explanation: "Half." }],
    });
  });

  it("sets aside what it can't handle, with a reason", () => {
    expect(readProblem({ ...raw, language: "PostgreSQL" })).toEqual({ skip: "sql" });
    expect(readProblem({ ...raw, starter_code: raw.starter_code!.replace("List[int]:", "ListNode:") })).toEqual({ skip: "needs a driver" });
    expect(readProblem({ ...raw, examples: [{ input_output: "Input: [4]\n\nOutput: 2" }] })).toMatchObject({ skip: expect.stringContaining("unreadable") });
    expect(readExample("a drawing", ["n"])).toBeUndefined();
  });
});
