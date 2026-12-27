import { integer, integers, letters, windowFits } from "./accepts";
import { randomInts, randomString, type ProblemDef } from "./types";

function windowMaximums(nums: number[], k: number): number[] {
  const deque: number[] = [];
  const out: number[] = [];
  for (let i = 0; i < nums.length; i++) {
    while (deque.length && nums[deque[deque.length - 1]!]! <= nums[i]!) deque.pop();
    deque.push(i);
    if (deque[0]! <= i - k) deque.shift();
    if (i >= k - 1) out.push(nums[deque[0]!]!);
  }
  return out;
}

export const windowMaximumsProblem: ProblemDef = {
  id: "window-peaks",
  title: "Window Peaks",
  difficulty: "hard",
  statement: `Given a list of integers \`nums\` and a window size \`k\`, slide a window of \`k\` consecutive values from the left end to the right end, one step at a time.

Return the largest value in each window position, in order.

**Constraints**
- 1 ≤ \`k\` ≤ length of \`nums\` ≤ 100,000
- -10⁴ ≤ each value ≤ 10⁴`,
  params: ["nums", "k"],
  accepts: [integers(1, -1e4, 1e4), integer(1, 100_000)],
  acceptsTogether: windowFits,
  functionName: { python: "window_maximums", javascript: "windowMaximums" },
  examples: [
    { args: [[1, 4, 2, 0, 5, 3], 3], explanation: "Windows: [1,4,2] [4,2,0] [2,0,5] [0,5,3]." },
    { args: [[7], 1] },
  ],
  tests: [
    [[2, 2, 2], 2],
    [[9, 8, 7, 6], 2],
    [[1, 2, 3, 4], 4],
    [[-3, -1, -2], 1],
    [[5, 1, 1, 1, 1, 5], 3],
    [randomInts(61, 100000, -10000, 10000), 5000],
    [Array.from({ length: 100000 }, (_, i) => 10000 - Math.floor(i / 5)), 50000],
  ],
  compare: "exact",
  solve: windowMaximums as ProblemDef["solve"],
  expectedApproach: "Monotonic deque of indices with decreasing values: drop smaller values from the back and expired indices from the front. O(n).",
  commonMistakes: [
    "Recomputing the max of every window, which is O(n·k) and times out.",
    "Storing values instead of indices, so you can't tell when one leaves the window.",
    "Using a list's pop(0) in Python, which is O(n) each time.",
  ],
  hints: [
    "When a new value enters the window, can any older values never be the maximum again?",
    "Keep only candidates that could still become a maximum, in an order that makes the current maximum easy to read.",
    "Use a deque of indices with decreasing values: pop from the back while smaller, pop from the front when the index leaves the window, the front is the max.",
  ],
  complexity: { time: "O(n)", space: "O(k)" },
  reference: {
    python: `from collections import deque

def window_maximums(nums, k):
    dq, out = deque(), []
    for i, n in enumerate(nums):
        while dq and nums[dq[-1]] <= n:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out
`,
    javascript: `function windowMaximums(nums, k) {
  const dq = new Array(nums.length);
  let head = 0, tail = 0;
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    while (tail > head && nums[dq[tail - 1]] <= nums[i]) tail--;
    dq[tail++] = i;
    if (dq[head] <= i - k) head++;
    if (i >= k - 1) out.push(nums[dq[head]]);
  }
  return out;
}
`,
  },
};

function trappedWater(heights: number[]): number {
  let left = 0;
  let right = heights.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  while (left < right) {
    if (heights[left]! < heights[right]!) {
      leftMax = Math.max(leftMax, heights[left]!);
      water += leftMax - heights[left]!;
      left++;
    } else {
      rightMax = Math.max(rightMax, heights[right]!);
      water += rightMax - heights[right]!;
      right--;
    }
  }
  return water;
}

export const trappedWaterProblem: ProblemDef = {
  id: "rainwater-wall",
  title: "Rainwater Wall",
  difficulty: "hard",
  statement: `A wall is built from columns of width 1. \`heights[i]\` is the height of column \`i\`.

After heavy rain, water settles in the dips between columns. Return the total units of water held.

**Constraints**
- 0 ≤ length of \`heights\` ≤ 100,000
- 0 ≤ each height ≤ 10⁴`,
  params: ["heights"],
  accepts: [integers(0, 0, 1e4)],
  functionName: { python: "trapped_water", javascript: "trappedWater" },
  examples: [
    { args: [[3, 0, 2, 0, 4]], explanation: "3 + 1 + 3 units above columns 1, 2 and 3." },
    { args: [[1, 2, 3]], explanation: "Nothing holds water on a slope." },
  ],
  tests: [
    [[]],
    [[5]],
    [[2, 0, 2]],
    [[4, 2, 0, 3, 2, 5]],
    [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]],
    [[5, 4, 3, 2, 1]],
    [randomInts(71, 100000, 0, 10000)],
  ],
  compare: "exact",
  solve: trappedWater as ProblemDef["solve"],
  expectedApproach: "Water above each column is min(max to the left, max to the right) minus its height. Two pointers moving inward from the lower side give O(n) time and O(1) space.",
  commonMistakes: [
    "Scanning left and right from every column, which is O(n²).",
    "Counting water above the tallest edges, which has nowhere to stay.",
    "Off-by-one errors when the two pointers meet.",
  ],
  hints: [
    "Pick one column. What decides how high water can stand above it?",
    "The level above a column is limited by the tallest wall on each side. Can you know those without rescanning every time?",
    "Precompute max-from-left and max-from-right arrays, or use two pointers that always move the side with the lower wall.",
  ],
  complexity: { time: "O(n)", space: "O(1)" },
  reference: {
    python: `def trapped_water(heights):
    left, right = 0, len(heights) - 1
    left_max = right_max = water = 0
    while left < right:
        if heights[left] < heights[right]:
            left_max = max(left_max, heights[left])
            water += left_max - heights[left]
            left += 1
        else:
            right_max = max(right_max, heights[right])
            water += right_max - heights[right]
            right -= 1
    return water
`,
    javascript: `function trappedWater(heights) {
  let left = 0, right = heights.length - 1, leftMax = 0, rightMax = 0, water = 0;
  while (left < right) {
    if (heights[left] < heights[right]) {
      leftMax = Math.max(leftMax, heights[left]); water += leftMax - heights[left]; left++;
    } else {
      rightMax = Math.max(rightMax, heights[right]); water += rightMax - heights[right]; right--;
    }
  }
  return water;
}
`,
  },
};

function shortestWindow(s: string, t: string): string {
  if (!t) return "";
  const need = new Map<string, number>();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = t.length;
  let left = 0;
  let bestStart = 0;
  let bestLen = Infinity;
  for (let right = 0; right < s.length; right++) {
    const c = s[right]!;
    if ((need.get(c) ?? 0) > 0) missing--;
    need.set(c, (need.get(c) ?? 0) - 1);
    while (missing === 0) {
      if (right - left + 1 < bestLen) {
        bestLen = right - left + 1;
        bestStart = left;
      }
      const l = s[left]!;
      need.set(l, need.get(l)! + 1);
      if (need.get(l)! > 0) missing++;
      left++;
    }
  }
  return bestLen === Infinity ? "" : s.slice(bestStart, bestStart + bestLen);
}

export const shortestWindowProblem: ProblemDef = {
  id: "shortest-covering-window",
  title: "Shortest Covering Window",
  difficulty: "hard",
  statement: `Given strings \`s\` and \`t\`, return the shortest contiguous part of \`s\` that contains every character of \`t\`, **including repeats** (if \`t\` has two \`a\`s, the part needs at least two).

If several parts tie for shortest, return the one that starts first. If none exists, or \`t\` is empty, return an empty string.

**Constraints**
- 0 ≤ length of \`s\`, \`t\` ≤ 100,000
- Letters only, case-sensitive`,
  params: ["s", "t"],
  accepts: [letters, letters],
  functionName: { python: "shortest_window", javascript: "shortestWindow" },
  examples: [
    { args: ["xaybzcab", "abc"], explanation: "\"zcab\" is the shortest part with an a, a b and a c." },
    { args: ["aa", "aa"] },
    { args: ["abc", "d"] },
  ],
  tests: [
    ["", "a"],
    ["a", ""],
    ["a", "a"],
    ["ab", "b"],
    ["bba", "ab"],
    ["ADOBECODEBANC", "ABC"],
    ["aaab", "aab"],
    ["Aa", "a"],
    [randomString(81, 100000, "abcdefghij"), "jjjihgf"],
    ["a".repeat(99999) + "b", "ab"],
  ],
  compare: "exact",
  solve: shortestWindow as ProblemDef["solve"],
  expectedApproach: "Sliding window with counts of what's still needed: grow right until everything is covered, then shrink from the left while it stays covered. O(|s| + |t|).",
  commonMistakes: [
    "Ignoring repeated characters in t.",
    "Checking every substring, which is far too slow.",
    "Returning a later window when an earlier one has the same length.",
  ],
  hints: [
    "If a stretch of s covers t, what can you say about any longer stretch containing it?",
    "Try growing a window to the right until it covers t, then shrinking it from the left. How do you know cheaply whether it still covers t?",
    "Keep a count of characters still needed and one 'missing' total. Decrease when the right edge adds a needed char; while missing is 0, record the window and move left.",
  ],
  complexity: { time: "O(|s| + |t|)", space: "O(alphabet)" },
  reference: {
    python: `def shortest_window(s, t):
    if not t:
        return ""
    need = {}
    for c in t:
        need[c] = need.get(c, 0) + 1
    missing, left, best = len(t), 0, (float("inf"), 0)
    for right, c in enumerate(s):
        if need.get(c, 0) > 0:
            missing -= 1
        need[c] = need.get(c, 0) - 1
        while missing == 0:
            if right - left + 1 < best[0]:
                best = (right - left + 1, left)
            need[s[left]] += 1
            if need[s[left]] > 0:
                missing += 1
            left += 1
    return "" if best[0] == float("inf") else s[best[1]:best[1] + best[0]]
`,
    javascript: `function shortestWindow(s, t) {
  if (!t) return "";
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) || 0) + 1);
  let missing = t.length, left = 0, bestStart = 0, bestLen = Infinity;
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    if ((need.get(c) || 0) > 0) missing--;
    need.set(c, (need.get(c) || 0) - 1);
    while (missing === 0) {
      if (right - left + 1 < bestLen) { bestLen = right - left + 1; bestStart = left; }
      need.set(s[left], need.get(s[left]) + 1);
      if (need.get(s[left]) > 0) missing++;
      left++;
    }
  }
  return bestLen === Infinity ? "" : s.slice(bestStart, bestStart + bestLen);
}
`,
  },
};
