import { brackets, integer, integers, onePair } from "./accepts";
import { randomInts, type ProblemDef } from "./types";

function pairSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i]!);
    if (j !== undefined) return [j, i];
    if (!seen.has(nums[i]!)) seen.set(nums[i]!, i);
  }
  return [];
}

function largePairSumCase(): [number[], number] {
  const nums = randomInts(11, 20000, 1, 1_000_000).map((n) => n * 2 + 100);
  nums[12345] = 7;
  nums[19998] = 10;
  return [nums, 17];
}

export const pairSumProblem: ProblemDef = {
  id: "pair-sum",
  title: "Pair Sum",
  difficulty: "easy",
  statement: `You are given a list of integers \`nums\` and an integer \`target\`.

Find the two **different positions** whose values add up to \`target\`, and return their indices as a list \`[i, j]\` with \`i < j\`.

Every input has exactly one such pair.

**Constraints**
- 2 ≤ length of \`nums\` ≤ 20,000
- Values and \`target\` fit in a 32-bit signed integer`,
  params: ["nums", "target"],
  accepts: [integers(2), integer()],
  acceptsTogether: onePair,
  functionName: { python: "pair_sum", javascript: "pairSum" },
  examples: [
    { args: [[3, 9, 14, 4], 13], explanation: "9 + 4 = 13, at positions 1 and 3." },
    { args: [[5, 5], 10] },
    { args: [[-2, 8, 1], -1] },
  ],
  tests: [
    [[1, 2], 3],
    [[0, 4, 3, 0], 0],
    [[-5, -3, 7, 2], 4],
    [[10, 20, 30, 40, 50], 90],
    [[2, 2, 3], 4],
    [[1_000_000_000, -1_000_000_000, 5], 0],
    largePairSumCase(),
  ],
  compare: "exact",
  solve: pairSum as ProblemDef["solve"],
  expectedApproach:
    "One pass with a hash map from value to index. For each value, check whether target minus it was already seen. O(n) time.",
  commonMistakes: [
    "Using the same position twice when target is double a value.",
    "Returning values instead of indices.",
    "Checking every pair, which is O(n²) and too slow for 20,000 numbers.",
  ],
  hints: [
    "For one number, what other value would you need to find?",
    "Could you remember what you've already seen so that check is fast?",
    "Store each value's index in a hash map. For each number, look up target minus that number before adding it.",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def pair_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen.setdefault(n, i)
    return []
`,
    javascript: `function pairSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
    if (!seen.has(nums[i])) seen.set(nums[i], i);
  }
  return [];
}
`,
  },
};

function isBalanced(s: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const c of s) {
    if (c === "(" || c === "[" || c === "{") stack.push(c);
    else if (stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}

export const balancedBracketsProblem: ProblemDef = {
  id: "balanced-brackets",
  title: "Balanced Brackets",
  difficulty: "easy",
  statement: `A string \`s\` contains only the characters \`( ) [ ] { }\`.

Return \`true\` if every opening bracket is closed by the same kind of bracket, in the right order, and \`false\` otherwise. An empty string is balanced.

**Constraints**
- 0 ≤ length of \`s\` ≤ 100,000`,
  params: ["s"],
  accepts: [brackets],
  functionName: { python: "is_balanced", javascript: "isBalanced" },
  examples: [
    { args: ["([]{})"] },
    { args: ["(]"], explanation: "A square bracket cannot close a round one." },
    { args: ["{[}]"], explanation: "The brackets cross instead of nesting." },
  ],
  tests: [
    [""],
    ["("],
    [")"],
    ["()()"],
    ["(((())))"],
    ["([)]"],
    ["]["],
    ["{{[[(())]]}}"],
    ["(".repeat(50000) + ")".repeat(50000)],
    ["(".repeat(50000) + ")".repeat(49999) + "]"],
  ],
  compare: "exact",
  solve: isBalanced as ProblemDef["solve"],
  expectedApproach: "Use a stack of open brackets. Each closing bracket must match the top of the stack. At the end the stack must be empty.",
  commonMistakes: [
    "Only counting brackets, which accepts crossed pairs like {[}].",
    "Popping from an empty stack when the string starts with a closing bracket.",
    "Forgetting to check the stack is empty at the end.",
  ],
  hints: [
    "When you see a closing bracket, which opening bracket must it match?",
    "The most recent unmatched opening bracket is the one that matters. What structure keeps track of 'most recent'?",
    "Push opening brackets onto a stack. On a closing bracket, pop and check the kinds match. Return whether the stack ends empty.",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in "([{":
            stack.append(c)
        elif not stack or stack.pop() != pairs[c]:
            return False
    return not stack
`,
    javascript: `function isBalanced(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const c of s) {
    if ("([{".includes(c)) stack.push(c);
    else if (stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}
`,
  },
};

function longestRun(nums: number[]): number {
  let best = 0;
  let current = 0;
  for (let i = 0; i < nums.length; i++) {
    current = i > 0 && nums[i] === nums[i - 1] ? current + 1 : 1;
    best = Math.max(best, current);
  }
  return best;
}

export const longestRunProblem: ProblemDef = {
  id: "longest-run",
  title: "Longest Run",
  difficulty: "easy",
  statement: `Given a list of integers \`nums\`, return the length of the longest stretch of **consecutive positions** that all hold the same value.

Return \`0\` for an empty list.

**Constraints**
- 0 ≤ length of \`nums\` ≤ 100,000`,
  params: ["nums"],
  accepts: [integers()],
  functionName: { python: "longest_run", javascript: "longestRun" },
  examples: [
    { args: [[4, 4, 1, 1, 1, 4]], explanation: "The three 1s in a row." },
    { args: [[7]] },
    { args: [[2, 3, 2, 3]] },
  ],
  tests: [
    [[]],
    [[5, 5, 5, 5]],
    [[1, 2, 2, 3, 3, 3, 2, 2]],
    [[-1, -1, 0, -1]],
    [[9, 8, 7, 7]],
    [randomInts(21, 100000, 0, 1)],
    [new Array(30000).fill(1)],
  ],
  compare: "exact",
  solve: longestRun as ProblemDef["solve"],
  expectedApproach: "Single pass keeping the current run length and the best seen so far.",
  commonMistakes: [
    "Returning 1 instead of 0 for an empty list.",
    "Not counting a run that reaches the end of the list.",
    "Counting how often a value appears overall instead of in a row.",
  ],
  hints: [
    "As you walk through the list, what do you need to remember about the numbers just before?",
    "Keep a counter for the run you're in, and reset it when the value changes.",
    "Track current and best: if nums[i] equals nums[i-1], current += 1, otherwise current = 1; update best each step.",
  ],
  complexity: { time: "O(n)", space: "O(1)" },
  reference: {
    python: `def longest_run(nums):
    best = current = 0
    for i, n in enumerate(nums):
        current = current + 1 if i > 0 and n == nums[i - 1] else 1
        best = max(best, current)
    return best
`,
    javascript: `function longestRun(nums) {
  let best = 0, current = 0;
  for (let i = 0; i < nums.length; i++) {
    current = i > 0 && nums[i] === nums[i - 1] ? current + 1 : 1;
    best = Math.max(best, current);
  }
  return best;
}
`,
  },
};

function largestNumber(nums: number[]): number {
  let best = nums[0]!;
  for (const n of nums) if (n > best) best = n;
  return best;
}

/** The simplest problem of all. */
export const largestNumberProblem: ProblemDef = {
  id: "largest-number",
  title: "Largest Number",
  difficulty: "easy",
  statement: `You are given a list of integers \`nums\`.

Return the **largest** value in the list.

**Constraints**
- 1 ≤ length of \`nums\` ≤ 100,000
- Values fit in a 32-bit signed integer and may be negative`,
  params: ["nums"],
  accepts: [integers(1)],
  functionName: { python: "largest_number", javascript: "largestNumber" },
  examples: [
    { args: [[3, 9, 14, 4]], explanation: "14 is larger than every other value." },
    { args: [[-7, -2, -30]], explanation: "All values are negative; -2 is the largest." },
    { args: [[5]] },
  ],
  tests: [
    [[1, 2, 3]],
    [[3, 2, 1]],
    [[-1]],
    [[-5, -9, -1, -4]],
    [[0, 0, 0]],
    [[7, 7, 2, 7]],
    [[-2_000_000_000, 2_000_000_000]],
    [randomInts(21, 100000, -1_000_000, 1_000_000)],
  ],
  compare: "exact",
  solve: largestNumber as ProblemDef["solve"],
  expectedApproach:
    "One pass: keep the largest value seen so far, starting from the first element, and compare each value against it. O(n) time, O(1) space. Using the built-in max is acceptable; ask them how it works underneath.",
  commonMistakes: [
    "Starting the running maximum at 0, which is wrong when every value is negative.",
    "Sorting the list first, which is O(n log n) when one pass is enough.",
  ],
  hints: [
    "If you looked at the numbers one at a time, what would you need to remember as you go?",
    "What should that remembered value be before you've looked at anything? Think about a list of only negative numbers.",
    "Start with the first element as the best so far, then walk the list and replace it whenever you see something larger.",
  ],
  complexity: { time: "O(n)", space: "O(1)" },
  reference: {
    python: `def largest_number(nums):
    best = nums[0]
    for n in nums:
        if n > best:
            best = n
    return best
`,
    javascript: `function largestNumber(nums) {
  let best = nums[0];
  for (const n of nums) if (n > best) best = n;
  return best;
}
`,
  },
};
