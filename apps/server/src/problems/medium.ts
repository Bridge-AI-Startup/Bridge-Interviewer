import { bookings, integers, printable, productsFit, words } from "./accepts";
import { randomInts, randomString, type ProblemDef } from "./types";

function groupAnagrams(words: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const w of words) {
    const key = [...w].sort().join("");
    groups.set(key, [...(groups.get(key) ?? []), w]);
  }
  return [...groups.values()];
}

export const groupAnagramsProblem: ProblemDef = {
  id: "anagram-groups",
  title: "Anagram Groups",
  difficulty: "medium",
  statement: `Given a list of lowercase words \`words\`, put words that are **anagrams** of each other (the same letters, rearranged) into the same group.

Return the list of groups. The order of the groups, and of the words inside each group, does not matter. Keep duplicate words.

**Constraints**
- 0 ≤ number of words ≤ 10,000
- Each word has 0 to 20 lowercase letters`,
  params: ["words"],
  accepts: [words],
  functionName: { python: "group_anagrams", javascript: "groupAnagrams" },
  examples: [
    { args: [["rat", "tar", "art", "star", "tsar", "cat"]] },
    { args: [[""]] },
    { args: [["ab", "ba", "ab"]], explanation: "Duplicates stay in their group." },
  ],
  tests: [
    [[]],
    [["a"]],
    [["abc", "bca", "cab", "xyz", "zyx", "q"]],
    [["", "", "a"]],
    [["listen", "silent", "enlist", "google", "gogole"]],
    [Array.from({ length: 10000 }, (_, i) => randomString(100 + (i % 500), 8, "abcde"))],
  ],
  compare: "unordered-groups",
  solve: groupAnagrams as ProblemDef["solve"],
  expectedApproach: "Hash map keyed by a canonical form of each word (its sorted letters, or a letter count). O(n·k log k).",
  commonMistakes: [
    "Comparing every pair of words, which is O(n²).",
    "Losing duplicate words by using a set.",
    "Using a list as a dictionary key in Python instead of a string or tuple.",
  ],
  hints: [
    "What do two anagrams have in common that you could compute from each word on its own?",
    "If you could turn each word into the same 'signature' as its anagrams, how would you collect them?",
    "Use the sorted letters of each word as a key in a hash map from key to list of words.",
  ],
  complexity: { time: "O(n · k log k)", space: "O(n · k)" },
  reference: {
    python: `def group_anagrams(words):
    groups = {}
    for w in words:
        groups.setdefault("".join(sorted(w)), []).append(w)
    return list(groups.values())
`,
    javascript: `function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
`,
  },
};

function mergeIntervals(intervals: number[][]): number[][] {
  const sorted = intervals.map((i) => [...i]).sort((a, b) => a[0]! - b[0]!);
  const merged: number[][] = [];
  for (const [start, end] of sorted as [number, number][]) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]!) last[1] = Math.max(last[1]!, end);
    else merged.push([start, end]);
  }
  return merged;
}

function largeIntervals(): number[][] {
  const starts = randomInts(31, 20000, 0, 1_000_000);
  const lengths = randomInts(32, 20000, 0, 40);
  return starts.map((s, i) => [s, s + lengths[i]!]);
}

export const mergeIntervalsProblem: ProblemDef = {
  id: "merge-bookings",
  title: "Merge Bookings",
  difficulty: "medium",
  statement: `A room's bookings are given as \`intervals\`, a list of \`[start, end]\` pairs with \`start ≤ end\`. They are in no particular order.

Merge every set of bookings that overlap or touch (\`[1, 3]\` and \`[3, 5]\` touch), and return the merged bookings sorted by start time.

**Constraints**
- 0 ≤ number of intervals ≤ 20,000
- 0 ≤ start ≤ end ≤ 10⁹`,
  params: ["intervals"],
  accepts: [bookings],
  functionName: { python: "merge_intervals", javascript: "mergeIntervals" },
  examples: [
    { args: [[[8, 10], [1, 3], [2, 6]]], explanation: "[1, 3] and [2, 6] overlap." },
    { args: [[[1, 3], [3, 5]]], explanation: "Touching bookings merge." },
    { args: [[[4, 4]]] },
  ],
  tests: [
    [[]],
    [[[1, 10], [2, 3], [4, 5]]],
    [[[5, 6], [1, 2], [3, 4]]],
    [[[1, 4], [0, 0]]],
    [[[2, 3], [2, 2], [3, 3], [1, 3]]],
    [[[0, 1_000_000_000], [5, 7]]],
    [largeIntervals()],
  ],
  compare: "exact",
  solve: mergeIntervals as ProblemDef["solve"],
  expectedApproach: "Sort by start, then sweep, extending the last merged interval while the next one starts at or before its end. O(n log n).",
  commonMistakes: [
    "Not sorting first.",
    "Using start < end instead of start ≤ end, so touching bookings don't merge.",
    "Replacing the end instead of taking the larger end when one booking contains another.",
  ],
  hints: [
    "Would the problem be easier if the bookings were in some particular order?",
    "Once sorted by start, when can the next booking join the one you're building?",
    "Sort by start. Keep a result list; if the next start ≤ the last end, set last end = max(last end, next end), otherwise append.",
  ],
  complexity: { time: "O(n log n)", space: "O(n)" },
  reference: {
    python: `def merge_intervals(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
`,
    javascript: `function mergeIntervals(intervals) {
  const sorted = intervals.map((i) => [...i]).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
`,
  },
};

function longestUnique(s: string): number {
  const last = new Map<string, number>();
  let best = 0;
  let left = 0;
  for (let right = 0; right < s.length; right++) {
    const prev = last.get(s[right]!);
    if (prev !== undefined && prev >= left) left = prev + 1;
    last.set(s[right]!, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

export const longestUniqueProblem: ProblemDef = {
  id: "longest-unique-stretch",
  title: "Longest Unique Stretch",
  difficulty: "medium",
  statement: `Given a string \`s\`, return the length of the longest **contiguous** part of it in which no character appears twice.

**Constraints**
- 0 ≤ length of \`s\` ≤ 100,000
- \`s\` contains printable ASCII characters`,
  params: ["s"],
  accepts: [printable],
  functionName: { python: "longest_unique", javascript: "longestUnique" },
  examples: [
    { args: ["abcabd"], explanation: "\"cabd\" has no repeats." },
    { args: ["zzzz"] },
    { args: [""] },
  ],
  tests: [
    ["a"],
    ["au"],
    ["dvdf"],
    ["abba"],
    ["tmmzuxt"],
    ["  "],
    ["0123456789!@#"],
    [randomString(41, 100000, "abcdefghijklmnopqrstuvwxyz")],
    ["ab".repeat(50000)],
  ],
  compare: "exact",
  solve: longestUnique as ProblemDef["solve"],
  expectedApproach: "Sliding window with a map of each character's last position; jump the left edge past a repeat. O(n).",
  commonMistakes: [
    "Restarting the scan after every repeat, which is O(n²).",
    "Moving the left edge backwards when the repeat is before the window (\"abba\").",
    "Counting distinct characters in the whole string instead of a contiguous part.",
  ],
  hints: [
    "If you know a stretch has no repeats, what happens when you add one more character to it?",
    "Try a window with a left and right edge. When a repeat appears, where should the left edge move?",
    "Remember each character's last index. When s[right] was seen at or after left, set left to that index + 1. Track the best window size.",
  ],
  complexity: { time: "O(n)", space: "O(alphabet)" },
  reference: {
    python: `def longest_unique(s):
    last = {}
    best = left = 0
    for right, c in enumerate(s):
        if last.get(c, -1) >= left:
            left = last[c] + 1
        last[c] = right
        best = max(best, right - left + 1)
    return best
`,
    javascript: `function longestUnique(s) {
  const last = new Map();
  let best = 0, left = 0;
  for (let right = 0; right < s.length; right++) {
    if (last.has(s[right]) && last.get(s[right]) >= left) left = last.get(s[right]) + 1;
    last.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
  },
};

function productsExceptSelf(nums: number[]): number[] {
  const out = new Array<number>(nums.length).fill(1);
  let prefix = 1;
  for (let i = 0; i < nums.length; i++) {
    out[i] = prefix;
    prefix *= nums[i]!;
  }
  let suffix = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    out[i] = out[i]! * suffix;
    suffix *= nums[i]!;
  }
  return out.map((n) => (Object.is(n, -0) ? 0 : n));
}

export const productsExceptSelfProblem: ProblemDef = {
  id: "everyone-elses-product",
  title: "Everyone Else's Product",
  difficulty: "medium",
  statement: `Given a list of integers \`nums\`, return a list \`out\` of the same length where \`out[i]\` is the product of every value in \`nums\` **except** \`nums[i]\`.

Solve it **without division**, in O(n) time.

**Constraints**
- 2 ≤ length of \`nums\` ≤ 50,000
- -10 ≤ each value ≤ 10, and every product fits in a 32-bit signed integer`,
  params: ["nums"],
  accepts: [integers(2, -10, 10)],
  acceptsTogether: (nums: number[]) => productsFit(productsExceptSelf(nums)),
  functionName: { python: "products_except_self", javascript: "productsExceptSelf" },
  examples: [
    { args: [[2, 3, 4]], explanation: "3·4, 2·4, 2·3." },
    { args: [[5, 0, 2]], explanation: "Only position 1 avoids the zero." },
  ],
  tests: [
    [[1, 1]],
    [[0, 0, 3]],
    [[-1, 2, -3, 4]],
    [[1, 2, 3, 4, 5]],
    [[10, -10]],
    [[...randomInts(51, 49998, 1, 1), 2, 3]],
    [[...randomInts(52, 49999, -1, 1).map((n) => (n === 0 ? 1 : n)), 0]],
  ],
  compare: "exact",
  solve: productsExceptSelf as ProblemDef["solve"],
  expectedApproach: "Two passes: products of everything to the left, then multiply in products of everything to the right. O(n) time, O(1) extra space besides the output.",
  commonMistakes: [
    "Dividing the total product by nums[i], which breaks with zeros and isn't allowed.",
    "Nested loops, which are O(n²) and time out.",
    "Getting -0 in JavaScript and printing it oddly (it still equals 0).",
  ],
  hints: [
    "The product of everyone except i splits into two parts. What are they?",
    "Could you compute, in one pass, the product of everything to the left of each position?",
    "Fill out[i] with the running product from the left, then walk from the right multiplying each out[i] by the running product from the right.",
  ],
  complexity: { time: "O(n)", space: "O(1) extra" },
  reference: {
    python: `def products_except_self(nums):
    out = [1] * len(nums)
    prefix = 1
    for i, n in enumerate(nums):
        out[i] = prefix
        prefix *= n
    suffix = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= suffix
        suffix *= nums[i]
    return out
`,
    javascript: `function productsExceptSelf(nums) {
  const out = new Array(nums.length).fill(1);
  let prefix = 1;
  for (let i = 0; i < nums.length; i++) { out[i] = prefix; prefix *= nums[i]; }
  let suffix = 1;
  for (let i = nums.length - 1; i >= 0; i--) { out[i] *= suffix; suffix *= nums[i]; }
  return out;
}
`,
  },
};
