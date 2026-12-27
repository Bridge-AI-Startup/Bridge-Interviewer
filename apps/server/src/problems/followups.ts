import { bookings, brackets, integer, integers, letters, lowercase, printable, productsFit, windowFits } from "./accepts";
import { randomInts, randomString, type FollowUpDef, type PartDef } from "./types";

/**
 * Prepared follow-up parts, by problem id, in the order they are asked. Every
 * candidate gets the same ones: the interviewer moves to the next part once
 * the current part's hidden tests pass. Each part has its own function, so the
 * earlier solution stays in the editor untouched.
 */

type Solve = PartDef["solve"];

// ---- Largest Number ----

function secondLargest(nums: number[]): number {
  let best = -Infinity;
  let second = -Infinity;
  for (const n of nums) {
    if (n > best) {
      second = best;
      best = n;
    } else if (n < best && n > second) {
      second = n;
    }
  }
  return second;
}

function largestK(nums: number[], k: number): number[] {
  return [...nums].sort((a, b) => b - a).slice(0, k);
}

const secondLargestPart: FollowUpDef = {
  title: "Second Largest",
  whatsNew: "Return the second largest distinct value instead of the largest.",
  statement: `Return the **second largest distinct value** in \`nums\`.

Repeats of the largest value don't count: in \`[7, 7, 4]\` the answer is \`4\`.

**Constraints**
- 2 ≤ length of \`nums\` ≤ 100,000
- The list holds at least two different values
- Values fit in a 32-bit signed integer and may be negative`,
  params: ["nums"],
  accepts: [integers(2)],
  acceptsTogether: (nums: number[]) => (new Set(nums).size < 2 ? "nums needs at least two different values." : null),
  functionName: { python: "second_largest", javascript: "secondLargest" },
  examples: [
    { args: [[3, 9, 14, 4]], explanation: "14 is the largest, so 9 is next." },
    { args: [[7, 7, 4]], explanation: "The second 7 is a repeat of the largest, not the second largest." },
    { args: [[-7, -2, -30]] },
  ],
  tests: [
    [[1, 2]],
    [[2, 1]],
    [[5, 5, 5, 3]],
    [[3, 5, 5, 5]],
    [[-1, -1, -2, -2]],
    [[2_147_483_647, -2_147_483_648]],
    [[10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
    [[4, 8, 8, 6, 8, 7]],
    [randomInts(21, 100000, -1_000_000, 1_000_000)],
  ],
  compare: "exact",
  solve: secondLargest as Solve,
  expectedApproach:
    "One pass keeping the largest and the second largest. When a value beats the largest, the old largest becomes the second. A value equal to the largest changes nothing.",
  commonMistakes: [
    "Counting a repeat of the largest as the second largest.",
    "Forgetting to demote the old largest when a new largest arrives.",
    "Starting both trackers at 0 or -1, which breaks on negative lists.",
  ],
  hints: [
    "What two things do you need to remember as you walk the list?",
    "When you find a new largest, what happens to the value that used to be the largest?",
    "Keep `best` and `second`. If n > best: second = best, best = n. Else if n is below best and above second: second = n.",
  ],
  complexity: { time: "O(n)", space: "O(1)" },
  reference: {
    python: `def second_largest(nums):
    best = None
    second = None
    for n in nums:
        if best is None or n > best:
            second = best
            best = n
        elif n < best and (second is None or n > second):
            second = n
    return second
`,
    javascript: `function secondLargest(nums) {
  let best = -Infinity;
  let second = -Infinity;
  for (const n of nums) {
    if (n > best) {
      second = best;
      best = n;
    } else if (n < best && n > second) {
      second = n;
    }
  }
  return second;
}
`,
  },
};

const largestKPart: FollowUpDef = {
  title: "Top K",
  whatsNew: "Return the k largest values, not just one or two.",
  statement: `You are given \`nums\` and an integer \`k\`. Return the \`k\` **largest values**, largest first.

Repeats count this time: for \`[7, 7, 4]\` and \`k = 2\` the answer is \`[7, 7]\`.

**Constraints**
- 1 ≤ \`k\` ≤ length of \`nums\` ≤ 100,000
- Values fit in a 32-bit signed integer and may be negative`,
  params: ["nums", "k"],
  accepts: [integers(1), integer(1, 100_000)],
  acceptsTogether: windowFits,
  functionName: { python: "largest_k", javascript: "largestK" },
  examples: [{ args: [[3, 9, 14, 4], 2] }, { args: [[7, 7, 4], 2] }, { args: [[-7, -2, -30], 3] }],
  tests: [
    [[5], 1],
    [[1, 2, 3, 4, 5], 5],
    [[1, 2, 3, 4, 5], 1],
    [[4, 4, 4, 4], 3],
    [[-5, -1, -3], 2],
    [[9, 1, 8, 2, 7, 3], 4],
    [randomInts(22, 100000, -1_000_000, 1_000_000), 10],
    [randomInts(23, 100000, -50, 50), 1000],
  ],
  compare: "exact",
  solve: largestK as Solve,
  expectedApproach:
    "Sorting the whole list and taking the first k works in O(n log n). Better when k is small: keep a min-heap of the k largest seen so far, O(n log k).",
  commonMistakes: [
    "Returning the values smallest first.",
    "Dropping repeats, which the second part asked for but this part does not.",
    "Running the single-largest scan k times and removing each find, which is O(n·k).",
  ],
  hints: [
    "What is the simplest correct way, even if it does more work than needed?",
    "If k is tiny and the list is huge, do you need the whole list in order?",
    "Keep a min-heap of size k. For each value, push it, and pop the smallest when the heap grows past k. Sort what is left, largest first.",
  ],
  complexity: { time: "O(n log k)", space: "O(k)" },
  reference: {
    python: `import heapq


def largest_k(nums, k):
    return heapq.nlargest(k, nums)
`,
    javascript: `function largestK(nums, k) {
  return [...nums].sort((a, b) => b - a).slice(0, k);
}
`,
  },
};

// ---- Pair Sum ----

function countPairs(nums: number[], target: number): number {
  const seen = new Map<number, number>();
  let count = 0;
  for (const n of nums) {
    count += seen.get(target - n) ?? 0;
    seen.set(n, (seen.get(n) ?? 0) + 1);
  }
  return count;
}

const countPairsPart: FollowUpDef = {
  title: "Count the Pairs",
  whatsNew: "There can now be many pairs, or none. Count them all.",
  statement: `The guarantee of exactly one pair is gone. Return **how many pairs** of different positions \`i < j\` have values that add up to \`target\`.

Positions matter, not values: in \`[3, 3, 3]\` with target \`6\` there are three pairs.

**Constraints**
- 0 ≤ length of \`nums\` ≤ 100,000
- Values and \`target\` fit in a 32-bit signed integer`,
  params: ["nums", "target"],
  accepts: [integers(), integer()],
  functionName: { python: "count_pairs", javascript: "countPairs" },
  examples: [
    { args: [[3, 9, 14, 4], 13], explanation: "Only 9 + 4." },
    { args: [[3, 3, 3], 6], explanation: "Positions (0, 1), (0, 2) and (1, 2)." },
    { args: [[1, 2, 3], 10] },
  ],
  tests: [
    [[], 5],
    [[5], 10],
    [[1, 5, 5, 1], 6],
    [[0, 0, 0, 0], 0],
    [[-2, 2, -2, 2], 0],
    [[1, 2, 3, 4, 5, 6], 7],
    [[4, 4], 9],
    [new Array(100000).fill(0), 0],
    [randomInts(24, 100000, -500, 500), 7],
  ],
  compare: "exact",
  solve: countPairs as Solve,
  expectedApproach:
    "One pass with a hash map from value to how many times it has been seen. For each value, add the count of (target − value) seen so far, then record the value. O(n) time.",
  commonMistakes: [
    "Keeping only one index per value, which misses pairs among repeats.",
    "Recording the value before looking up its complement, which pairs a position with itself.",
    "Building the list of pairs, which can be billions long, instead of counting.",
    "Checking every pair, which is O(n²) and too slow for 100,000 numbers.",
  ],
  hints: [
    "With repeats, is it enough to remember one position per value?",
    "When you reach a number, how many earlier numbers could complete a pair with it?",
    "Keep a map from value to how many times you've seen it. For each number, add the count stored for target minus it, then increase the count for the number itself.",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def count_pairs(nums, target):
    seen = {}
    count = 0
    for n in nums:
        count += seen.get(target - n, 0)
        seen[n] = seen.get(n, 0) + 1
    return count
`,
    javascript: `function countPairs(nums, target) {
  const seen = new Map();
  let count = 0;
  for (const n of nums) {
    count += seen.get(target - n) || 0;
    seen.set(n, (seen.get(n) || 0) + 1);
  }
  return count;
}
`,
  },
};

// ---- Balanced Brackets ----

function firstUnbalanced(s: string): number {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === "(" || c === "[" || c === "{") stack.push(i);
    else if (stack.length === 0 || s[stack.pop()!] !== pairs[c]) return i;
  }
  return stack.length === 0 ? -1 : stack[0]!;
}

const firstUnbalancedPart: FollowUpDef = {
  title: "Where It Breaks",
  whatsNew: "Instead of true or false, return the position of the bracket that breaks the balance.",
  statement: `Return \`-1\` if \`s\` is balanced. Otherwise return the **position of the bracket at fault**:

- If a closing bracket has nothing to close, or closes the wrong kind, return the position of the **first** such closing bracket.
- If every closing bracket matches but some brackets are never closed, return the position of the **first** opening bracket that is never closed.

**Constraints**
- 0 ≤ length of \`s\` ≤ 100,000`,
  params: ["s"],
  accepts: [brackets],
  functionName: { python: "first_unbalanced", javascript: "firstUnbalanced" },
  examples: [
    { args: ["([]{})"] },
    { args: ["(]"], explanation: "The ] at position 1 closes the wrong kind." },
    { args: ["()(()"], explanation: "The ( at position 2 is never closed." },
  ],
  tests: [
    [""],
    ["("],
    [")"],
    ["()()"],
    ["{[}]"],
    ["(("],
    ["(()"],
    ["())("],
    ["[{()}]("],
    ["(".repeat(50000) + ")".repeat(50000)],
    ["(".repeat(50000) + ")".repeat(49999)],
    ["(".repeat(50000) + ")".repeat(49999) + "]"],
  ],
  compare: "exact",
  solve: firstUnbalanced as Solve,
  expectedApproach:
    "The same stack, but holding positions instead of characters. A closing bracket that finds an empty stack or the wrong kind on top is the answer. At the end, the bottom of a non-empty stack is the first bracket never closed.",
  commonMistakes: [
    "Returning the top of the stack at the end, which is the last unclosed bracket, not the first.",
    "Storing characters, so the position is lost.",
    "Returning the position of the opening bracket when a closing bracket has the wrong kind.",
  ],
  hints: [
    "Your stack tells you whether it's balanced. What extra fact would it need to hold to say where?",
    "If the string ends with brackets still open, which of them was opened first, and where is it in your stack?",
    "Push positions. On a closing bracket, return its position if the stack is empty or the bracket at the popped position is the wrong kind. At the end return -1 if the stack is empty, else the first position in it.",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def first_unbalanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for i, c in enumerate(s):
        if c in "([{":
            stack.append(i)
        elif not stack or s[stack.pop()] != pairs[c]:
            return i
    return stack[0] if stack else -1
`,
    javascript: `function firstUnbalanced(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(" || c === "[" || c === "{") stack.push(i);
    else if (stack.length === 0 || s[stack.pop()] !== pairs[c]) return i;
  }
  return stack.length === 0 ? -1 : stack[0];
}
`,
  },
};

// ---- Longest Run ----

function runLengths(nums: number[]): number[][] {
  const out: number[][] = [];
  for (const n of nums) {
    const last = out[out.length - 1];
    if (last && last[0] === n) last[1]!++;
    else out.push([n, 1]);
  }
  return out;
}

const runLengthsPart: FollowUpDef = {
  title: "Every Run",
  whatsNew: "Return every run, in order, not only the length of the longest.",
  statement: `Describe \`nums\` as its runs. Return a list of \`[value, length]\` pairs, one for each stretch of consecutive equal values, in the order they appear.

Return an empty list for an empty list.

**Constraints**
- 0 ≤ length of \`nums\` ≤ 100,000`,
  params: ["nums"],
  accepts: [integers()],
  functionName: { python: "run_lengths", javascript: "runLengths" },
  examples: [
    { args: [[4, 4, 4, 1, 1, 4]], explanation: "The final 4 starts a new run: it doesn't join the first three." },
    { args: [[7]] },
    { args: [[]] },
  ],
  tests: [
    [[1, 2, 3]],
    [[5, 5, 5, 5]],
    [[0, 0, 1, 0, 0]],
    [[-1, -1, 2, 2, 2, -1]],
    [[1, 1, 2, 2, 1, 1, 2, 2]],
    [new Array(100000).fill(3)],
    [randomInts(25, 100000, 0, 2)],
  ],
  compare: "exact",
  solve: runLengths as Solve,
  expectedApproach: "One pass. If the value equals the last run's value, add one to that run; otherwise start a new run of length one.",
  commonMistakes: [
    "Never writing out the final run.",
    "Merging runs of the same value that are separated by other values.",
    "Indexing past the end when comparing a value with the next one.",
  ],
  hints: [
    "In part one you kept the current run's length. What do you do with it now when the run ends?",
    "How will the last run get into your answer?",
    "Walk the list. If the answer is non-empty and its last pair has this value, add one to its length. Otherwise append [value, 1].",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def run_lengths(nums):
    out = []
    for n in nums:
        if out and out[-1][0] == n:
            out[-1][1] += 1
        else:
            out.append([n, 1])
    return out
`,
    javascript: `function runLengths(nums) {
  const out = [];
  for (const n of nums) {
    const last = out[out.length - 1];
    if (last && last[0] === n) last[1]++;
    else out.push([n, 1]);
  }
  return out;
}
`,
  },
};

// ---- Anagram Groups ----

function findAnagrams(text: string, word: string): number[] {
  const out: number[] = [];
  const k = word.length;
  if (k === 0 || k > text.length) return out;
  const need = new Array<number>(26).fill(0);
  for (const c of word) need[c.charCodeAt(0) - 97]!++;
  let missing = k;
  for (let i = 0; i < text.length; i++) {
    const inIdx = text.charCodeAt(i) - 97;
    if (need[inIdx]! > 0) missing--;
    need[inIdx]!--;
    if (i >= k) {
      const outIdx = text.charCodeAt(i - k) - 97;
      if (need[outIdx]! >= 0) missing++;
      need[outIdx]!++;
    }
    if (missing === 0) out.push(i - k + 1);
  }
  return out;
}

const findAnagramsPart: FollowUpDef = {
  title: "Anagrams Inside a Text",
  whatsNew: "Instead of grouping whole words, find every place an anagram of one word appears inside a longer text.",
  statement: `You are given two lowercase strings, \`text\` and \`word\`. Return the **starting positions**, in increasing order, of every contiguous part of \`text\` that is an anagram of \`word\`.

Return an empty list if \`word\` is empty or longer than \`text\`.

**Constraints**
- 0 ≤ length of \`text\`, \`word\` ≤ 100,000
- Lowercase letters only`,
  params: ["text", "word"],
  accepts: [lowercase, lowercase],
  functionName: { python: "find_anagrams", javascript: "findAnagrams" },
  examples: [
    { args: ["tarxrat", "rat"], explanation: "\"tar\" at 0 and \"rat\" at 4." },
    { args: ["abab", "ab"], explanation: "\"ab\", \"ba\" and \"ab\"." },
    { args: ["hello", "xyz"] },
  ],
  tests: [
    ["", "a"],
    ["a", ""],
    ["a", "a"],
    ["ab", "abc"],
    ["aaaa", "aa"],
    ["abcabc", "cab"],
    ["aabb", "ab"],
    ["a".repeat(100000), "a".repeat(50000)],
    [randomString(26, 100000, "abc"), "abcabcab"],
    [randomString(27, 100000, "ab"), randomString(28, 20000, "ab")],
  ],
  compare: "exact",
  solve: findAnagrams as Solve,
  expectedApproach:
    "A sliding window the length of the word, with letter counts. Slide one step at a time, adding the letter that enters and removing the one that leaves, and compare counts in constant time (26 letters, or a running count of letters still missing). O(n).",
  commonMistakes: [
    "Sorting every window, which is O(n·k log k) and too slow for long words.",
    "Rebuilding the letter counts from scratch for each window.",
    "Off-by-one on the window's start position.",
  ],
  hints: [
    "In part one, how did you decide two words were anagrams? What would that cost for every window?",
    "When the window moves one step, how much of it actually changes?",
    "Keep letter counts for a window as long as the word. Each step, add the entering letter and remove the leaving one, then compare with the word's counts.",
  ],
  complexity: { time: "O(n)", space: "O(1)" },
  reference: {
    python: `def find_anagrams(text, word):
    k = len(word)
    out = []
    if k == 0 or k > len(text):
        return out
    need = [0] * 26
    for c in word:
        need[ord(c) - 97] += 1
    window = [0] * 26
    for i, c in enumerate(text):
        window[ord(c) - 97] += 1
        if i >= k:
            window[ord(text[i - k]) - 97] -= 1
        if i >= k - 1 and window == need:
            out.append(i - k + 1)
    return out
`,
    javascript: `function findAnagrams(text, word) {
  const out = [];
  const k = word.length;
  if (k === 0 || k > text.length) return out;
  const need = new Array(26).fill(0);
  for (const c of word) need[c.charCodeAt(0) - 97]++;
  let missing = k;
  for (let i = 0; i < text.length; i++) {
    const entering = text.charCodeAt(i) - 97;
    if (need[entering] > 0) missing--;
    need[entering]--;
    if (i >= k) {
      const leaving = text.charCodeAt(i - k) - 97;
      if (need[leaving] >= 0) missing++;
      need[leaving]++;
    }
    if (missing === 0) out.push(i - k + 1);
  }
  return out;
}
`,
  },
};

// ---- Merge Bookings ----

function roomsNeeded(intervals: number[][]): number {
  const starts = intervals.map((i) => i[0]!).sort((a, b) => a - b);
  const ends = intervals.map((i) => i[1]!).sort((a, b) => a - b);
  let best = 0;
  let open = 0;
  let e = 0;
  for (const s of starts) {
    while (ends[e]! < s) {
      open--;
      e++;
    }
    open++;
    if (open > best) best = open;
  }
  return best;
}

function largeBookings(): number[][] {
  const starts = randomInts(29, 20000, 0, 1_000_000);
  const lengths = randomInts(30, 20000, 0, 5000);
  return starts.map((s, i) => [s, s + lengths[i]!]);
}

const roomsNeededPart: FollowUpDef = {
  title: "Rooms Needed",
  whatsNew: "The bookings can no longer share one room. Work out how many rooms are needed.",
  statement: `The same bookings now need rooms of their own. Return the **smallest number of rooms** so that no two bookings in the same room overlap or touch.

As before, \`[1, 3]\` and \`[3, 5]\` touch, so they need different rooms. Return \`0\` when there are no bookings.

**Constraints**
- 0 ≤ number of intervals ≤ 20,000
- 0 ≤ start ≤ end ≤ 10⁹`,
  params: ["intervals"],
  accepts: [bookings],
  functionName: { python: "rooms_needed", javascript: "roomsNeeded" },
  examples: [
    { args: [[[1, 4], [2, 5], [7, 9]]], explanation: "The first two overlap; the third can reuse a room." },
    { args: [[[1, 3], [3, 5]]], explanation: "They touch at 3." },
    { args: [[[1, 2], [3, 4]]] },
  ],
  tests: [
    [[]],
    [[[5, 5]]],
    [[[1, 10], [2, 3], [4, 5], [6, 7]]],
    [[[1, 10], [2, 9], [3, 8], [4, 7]]],
    [[[0, 0], [0, 0], [0, 0]]],
    [[[9, 12], [1, 2], [2, 3], [3, 4]]],
    [[[0, 1_000_000_000], [5, 6], [1_000_000_000, 1_000_000_000]]],
    [largeBookings()],
  ],
  compare: "exact",
  solve: roomsNeeded as Solve,
  expectedApproach:
    "The answer is the most bookings in progress at one moment. Sort the start times and the end times separately and sweep: a start opens a room, an end strictly before the next start frees one. Or use a min-heap of end times. O(n log n).",
  commonMistakes: [
    "Freeing a room when a booking ends at the same moment the next starts: touching bookings clash.",
    "Counting how many bookings each one overlaps, which gives the wrong answer for chains.",
    "Comparing every pair of bookings, which is O(n²).",
  ],
  hints: [
    "At a single moment in time, what decides how many rooms are in use?",
    "If you walked through time from left to right, which events change the number of rooms in use?",
    "Sort the starts and the ends. For each start in order, first free a room for every end that is strictly earlier, then take a room. Track the largest count.",
  ],
  complexity: { time: "O(n log n)", space: "O(n)" },
  reference: {
    python: `def rooms_needed(intervals):
    starts = sorted(i[0] for i in intervals)
    ends = sorted(i[1] for i in intervals)
    best = open_rooms = e = 0
    for s in starts:
        while ends[e] < s:
            open_rooms -= 1
            e += 1
        open_rooms += 1
        best = max(best, open_rooms)
    return best
`,
    javascript: `function roomsNeeded(intervals) {
  const starts = intervals.map((i) => i[0]).sort((a, b) => a - b);
  const ends = intervals.map((i) => i[1]).sort((a, b) => a - b);
  let best = 0;
  let open = 0;
  let e = 0;
  for (const s of starts) {
    while (ends[e] < s) {
      open--;
      e++;
    }
    open++;
    if (open > best) best = open;
  }
  return best;
}
`,
  },
};

// ---- Longest Unique Stretch ----

function longestKDistinct(s: string, k: number): number {
  const counts = new Map<string, number>();
  let best = 0;
  let left = 0;
  for (let right = 0; right < s.length; right++) {
    const c = s[right]!;
    counts.set(c, (counts.get(c) ?? 0) + 1);
    while (counts.size > k) {
      const out = s[left]!;
      const n = counts.get(out)! - 1;
      if (n === 0) counts.delete(out);
      else counts.set(out, n);
      left++;
    }
    if (right - left + 1 > best) best = right - left + 1;
  }
  return best;
}

const longestKDistinctPart: FollowUpDef = {
  title: "At Most K Different",
  whatsNew: "Repeats are now allowed, but the stretch may use at most k different characters.",
  statement: `Given a string \`s\` and an integer \`k\`, return the length of the longest **contiguous** part of \`s\` that uses **at most \`k\` different characters**. A character may repeat as often as it likes.

**Constraints**
- 0 ≤ length of \`s\` ≤ 100,000
- 0 ≤ \`k\` ≤ 100
- \`s\` contains printable ASCII characters`,
  params: ["s", "k"],
  accepts: [printable, integer(0, 100)],
  functionName: { python: "longest_k_distinct", javascript: "longestKDistinct" },
  examples: [
    { args: ["aabcbbc", 2], explanation: "\"bcbbc\" uses only b and c." },
    { args: ["aaaa", 1] },
    { args: ["abc", 0] },
  ],
  tests: [
    ["", 3],
    ["a", 1],
    ["abcabc", 3],
    ["abcabc", 1],
    ["abaccc", 2],
    ["aabbccdd", 2],
    ["abcdef", 10],
    ["ab".repeat(50000), 1],
    [randomString(31, 100000, "abcdefgh"), 3],
    [randomString(32, 100000, "ab"), 2],
  ],
  compare: "exact",
  solve: longestKDistinct as Solve,
  expectedApproach:
    "The same sliding window, but with a count per character instead of a last-seen position. Grow on the right; while the window holds more than k different characters, shrink from the left, deleting a character when its count reaches zero. O(n).",
  commonMistakes: [
    "Not removing a character from the map when its count hits zero, so the number of different characters is overcounted.",
    "Restarting the window from scratch instead of shrinking it, which is O(n²).",
    "Mishandling k = 0.",
  ],
  hints: [
    "Your window used to be valid when it had no repeats. What makes it valid now?",
    "What do you need to know about the window to tell how many different characters it holds, and to keep that right as the left edge moves?",
    "Keep a map of character counts for the window. After adding the right character, move the left edge forward, lowering counts and deleting zeros, until at most k characters remain.",
  ],
  complexity: { time: "O(n)", space: "O(k)" },
  reference: {
    python: `def longest_k_distinct(s, k):
    counts = {}
    best = left = 0
    for right, c in enumerate(s):
        counts[c] = counts.get(c, 0) + 1
        while len(counts) > k:
            out = s[left]
            counts[out] -= 1
            if counts[out] == 0:
                del counts[out]
            left += 1
        best = max(best, right - left + 1)
    return best
`,
    javascript: `function longestKDistinct(s, k) {
  const counts = new Map();
  let best = 0;
  let left = 0;
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    counts.set(c, (counts.get(c) || 0) + 1);
    while (counts.size > k) {
      const out = s[left];
      const n = counts.get(out) - 1;
      if (n === 0) counts.delete(out);
      else counts.set(out, n);
      left++;
    }
    if (right - left + 1 > best) best = right - left + 1;
  }
  return best;
}
`,
  },
};

// ---- Everyone Else's Product ----

function productsExceptNeighbours(nums: number[]): number[] {
  const n = nums.length;
  const out = new Array<number>(n).fill(1);
  let before = 1;
  for (let i = 0; i < n; i++) {
    out[i] = before;
    if (i >= 1) before *= nums[i - 1]!;
  }
  let after = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] = out[i]! * after + 0;
    if (i + 1 < n) after *= nums[i + 1]!;
  }
  return out;
}

const productsExceptNeighboursPart: FollowUpDef = {
  title: "Skip the Neighbours Too",
  whatsNew: "Each position now also leaves out the values next to it.",
  statement: `Return a list \`out\` of the same length where \`out[i]\` is the product of every value in \`nums\` **except** \`nums[i - 1]\`, \`nums[i]\` and \`nums[i + 1]\` (whichever of those exist).

When nothing is left to multiply, the product is \`1\`. Still **without division**, in O(n) time.

**Constraints**
- 1 ≤ length of \`nums\` ≤ 50,000
- -10 ≤ each value ≤ 10, and every product fits in a 32-bit signed integer`,
  params: ["nums"],
  accepts: [integers(1, -10, 10)],
  acceptsTogether: (nums: number[]) => productsFit(productsExceptNeighbours(nums)),
  functionName: { python: "products_except_neighbours", javascript: "productsExceptNeighbours" },
  examples: [
    { args: [[2, 3, 4, 5, 6]], explanation: "out[0] leaves out 2 and 3: 4 × 5 × 6 = 120. out[2] leaves out 3, 4 and 5: 2 × 6 = 12." },
    { args: [[7, 8]], explanation: "Every position leaves out both values." },
    { args: [[1, 0, 3, 4]] },
  ],
  tests: [
    [[5]],
    [[1, 2, 3]],
    [[2, 2, 2, 2]],
    [[0, 0, 5, 6, 7]],
    [[-1, 2, -3, 4, -5]],
    [[3, 0, 2, 0, 4, 1]],
    [[10, 10, 10, 10, 10, 10, 10, 10, 10]],
    [randomInts(33, 50000, 0, 1).map((n) => (n === 0 ? 1 : -1))],
    [[...new Array(25000).fill(1), 2, 0, 3, ...new Array(24997).fill(-1)]],
  ],
  compare: "exact",
  solve: productsExceptNeighbours as Solve,
  expectedApproach:
    "The same two passes, shifted by one: out[i] is the product of everything before position i − 1 times the product of everything after position i + 1. Keep a running product that lags one position behind in each direction.",
  commonMistakes: [
    "Reading before the start or past the end of the list at the edges.",
    "Reusing the part-one answer and trying to divide out the neighbours, which fails on zeros and breaks the no-division rule.",
    "Multiplying a value into the running product one step too early, so a neighbour slips in.",
  ],
  hints: [
    "In part one, what did the left pass hold when it reached position i? What should it hold now?",
    "Can you make the running product lag one step further behind?",
    "Left pass: out[i] = product of nums[0..i-2]. Right pass: multiply out[i] by the product of nums[i+2..]. In each pass, fold a value into the running product one step later than in part one.",
  ],
  complexity: { time: "O(n)", space: "O(1) beyond the output" },
  reference: {
    python: `def products_except_neighbours(nums):
    n = len(nums)
    out = [1] * n
    before = 1
    for i in range(n):
        out[i] = before
        if i >= 1:
            before *= nums[i - 1]
    after = 1
    for i in range(n - 1, -1, -1):
        out[i] *= after
        if i + 1 < n:
            after *= nums[i + 1]
    return out
`,
    javascript: `function productsExceptNeighbours(nums) {
  const n = nums.length;
  const out = new Array(n).fill(1);
  let before = 1;
  for (let i = 0; i < n; i++) {
    out[i] = before;
    if (i >= 1) before *= nums[i - 1];
  }
  let after = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] = out[i] * after + 0;
    if (i + 1 < n) after *= nums[i + 1];
  }
  return out;
}
`,
  },
};

// ---- Window Peaks ----

function windowSpreads(nums: number[], k: number): number[] {
  const out: number[] = [];
  const high: number[] = [];
  const low: number[] = [];
  let highHead = 0;
  let lowHead = 0;
  for (let i = 0; i < nums.length; i++) {
    while (high.length > highHead && nums[high[high.length - 1]!]! <= nums[i]!) high.pop();
    high.push(i);
    while (low.length > lowHead && nums[low[low.length - 1]!]! >= nums[i]!) low.pop();
    low.push(i);
    if (high[highHead]! <= i - k) highHead++;
    if (low[lowHead]! <= i - k) lowHead++;
    if (i >= k - 1) out.push(nums[high[highHead]!]! - nums[low[lowHead]!]!);
  }
  return out;
}

const windowSpreadsPart: FollowUpDef = {
  title: "Window Spread",
  whatsNew: "For each window, return the gap between its largest and smallest value.",
  statement: `Slide the same window of \`k\` values. For each window position, return its **spread**: the largest value minus the smallest value.

**Constraints**
- 1 ≤ \`k\` ≤ length of \`nums\` ≤ 100,000
- -10⁴ ≤ each value ≤ 10⁴`,
  params: ["nums", "k"],
  accepts: [integers(1, -1e4, 1e4), integer(1, 100_000)],
  acceptsTogether: windowFits,
  functionName: { python: "window_spreads", javascript: "windowSpreads" },
  examples: [
    { args: [[4, 2, 12, 3, 8], 3], explanation: "Windows [4, 2, 12], [2, 12, 3] and [12, 3, 8]." },
    { args: [[5, 5, 5], 2] },
    { args: [[1, 9], 1], explanation: "A window of one value has no spread." },
  ],
  tests: [
    [[7], 1],
    [[1, 2, 3, 4, 5], 5],
    [[5, 4, 3, 2, 1], 2],
    [[1, 3, 1, 3, 1, 3], 2],
    [[-5, -1, -9, -3], 3],
    [[2, 2, 2, 2], 4],
    [randomInts(34, 100000, -10000, 10000), 1000],
    [Array.from({ length: 100000 }, (_, i) => i % 10000), 50000],
    [Array.from({ length: 100000 }, (_, i) => 10000 - (i % 10000)), 50000],
  ],
  compare: "exact",
  solve: windowSpreads as Solve,
  expectedApproach:
    "Two monotonic deques of positions, one decreasing for the maximum and one increasing for the minimum, both maintained as in part one. Each window's spread is the front of one minus the front of the other. O(n).",
  commonMistakes: [
    "Scanning each window for its minimum, which is O(n·k).",
    "Using the same comparison for both deques.",
    "Dropping an expired position from one deque but not the other.",
  ],
  hints: [
    "What did your structure from part one keep track of, and what's the mirror image of that?",
    "Could you run two of them side by side?",
    "Keep one deque of positions with decreasing values (front is the max) and one with increasing values (front is the min). Push, pop expired fronts, and output max minus min once the window is full.",
  ],
  complexity: { time: "O(n)", space: "O(k)" },
  reference: {
    python: `from collections import deque


def window_spreads(nums, k):
    out = []
    high = deque()
    low = deque()
    for i, n in enumerate(nums):
        while high and nums[high[-1]] <= n:
            high.pop()
        high.append(i)
        while low and nums[low[-1]] >= n:
            low.pop()
        low.append(i)
        if high[0] <= i - k:
            high.popleft()
        if low[0] <= i - k:
            low.popleft()
        if i >= k - 1:
            out.append(nums[high[0]] - nums[low[0]])
    return out
`,
    javascript: `function windowSpreads(nums, k) {
  const out = [];
  const high = [];
  const low = [];
  let highHead = 0;
  let lowHead = 0;
  for (let i = 0; i < nums.length; i++) {
    while (high.length > highHead && nums[high[high.length - 1]] <= nums[i]) high.pop();
    high.push(i);
    while (low.length > lowHead && nums[low[low.length - 1]] >= nums[i]) low.pop();
    low.push(i);
    if (high[highHead] <= i - k) highHead++;
    if (low[lowHead] <= i - k) lowHead++;
    if (i >= k - 1) out.push(nums[high[highHead]] - nums[low[lowHead]]);
  }
  return out;
}
`,
  },
};

// ---- Rainwater Wall ----

function largestPool(heights: number[]): number {
  const n = heights.length;
  const rightMax = new Array<number>(n).fill(0);
  let high = 0;
  for (let i = n - 1; i >= 0; i--) {
    rightMax[i] = high;
    if (heights[i]! > high) high = heights[i]!;
  }
  let best = 0;
  let pool = 0;
  let leftMax = 0;
  for (let i = 0; i < n; i++) {
    const water = Math.min(leftMax, rightMax[i]!) - heights[i]!;
    if (water > 0) {
      pool += water;
      if (pool > best) best = pool;
    } else {
      pool = 0;
    }
    if (heights[i]! > leftMax) leftMax = heights[i]!;
  }
  return best;
}

const largestPoolPart: FollowUpDef = {
  title: "Largest Pool",
  whatsNew: "Return the water in the single largest pool, not the total.",
  statement: `The water settles into separate **pools**. A pool is a stretch of neighbouring columns that all have water above them; a column with no water above it separates two pools.

Return the amount of water in the **largest pool**, or \`0\` if no water is held.

**Constraints**
- 0 ≤ length of \`heights\` ≤ 100,000
- 0 ≤ each height ≤ 10⁴`,
  params: ["heights"],
  accepts: [integers(0, 0, 1e4)],
  functionName: { python: "largest_pool", javascript: "largestPool" },
  examples: [
    { args: [[3, 0, 3, 1, 1, 4]], explanation: "A pool of 3 between the first two 3s, then a pool of 4 over the two 1s." },
    { args: [[4, 1, 2, 1, 4]], explanation: "One pool: the 2 in the middle is still under water." },
    { args: [[1, 2, 3]] },
  ],
  tests: [
    [[]],
    [[5]],
    [[2, 0, 2]],
    [[5, 0, 5, 0, 0, 5]],
    [[3, 2, 1, 2, 3]],
    [[1, 0, 1, 0, 1, 0, 1]],
    [[0, 5, 0, 0]],
    [[6, 1, 6, 6, 2, 2, 2, 6]],
    [randomInts(35, 100000, 0, 10000)],
    [Array.from({ length: 100000 }, (_, i) => (i % 2 === 0 ? 10000 : 0))],
  ],
  compare: "exact",
  solve: largestPool as Solve,
  expectedApproach:
    "Work out the water above each column as in part one: min(highest to the left, highest to the right) minus its height. Then walk left to right summing while the water is above zero, resetting at a column with none, and keep the largest sum. O(n).",
  commonMistakes: [
    "Splitting a pool at a low column that is still under water.",
    "Splitting pools only at the tallest columns.",
    "Using the two-pointer total from part one, which never knows each column's water in order.",
  ],
  hints: [
    "Part one added up the water above every column. What would you need to know about each column to tell where one pool stops?",
    "Once you know the water above each column, which simpler problem is left?",
    "Precompute the highest column to the right of each position. Walk left to right with a running left maximum: water = min(left, right) − height. Add it to the current pool while it's positive; reset the pool to zero when it isn't.",
  ],
  complexity: { time: "O(n)", space: "O(n)" },
  reference: {
    python: `def largest_pool(heights):
    n = len(heights)
    right_max = [0] * n
    high = 0
    for i in range(n - 1, -1, -1):
        right_max[i] = high
        high = max(high, heights[i])
    best = pool = left_max = 0
    for i, h in enumerate(heights):
        water = min(left_max, right_max[i]) - h
        if water > 0:
            pool += water
            best = max(best, pool)
        else:
            pool = 0
        left_max = max(left_max, h)
    return best
`,
    javascript: `function largestPool(heights) {
  const n = heights.length;
  const rightMax = new Array(n).fill(0);
  let high = 0;
  for (let i = n - 1; i >= 0; i--) {
    rightMax[i] = high;
    if (heights[i] > high) high = heights[i];
  }
  let best = 0;
  let pool = 0;
  let leftMax = 0;
  for (let i = 0; i < n; i++) {
    const water = Math.min(leftMax, rightMax[i]) - heights[i];
    if (water > 0) {
      pool += water;
      if (pool > best) best = pool;
    } else {
      pool = 0;
    }
    if (heights[i] > leftMax) leftMax = heights[i];
  }
  return best;
}
`,
  },
};

// ---- Shortest Covering Window ----

function countCoveringWindows(s: string, t: string): number {
  if (t.length === 0) return 0;
  const need = new Map<string, number>();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = t.length;
  let left = 0;
  let count = 0;
  for (let right = 0; right < s.length; right++) {
    const c = s[right]!;
    const n = need.get(c);
    if (n !== undefined) {
      if (n > 0) missing--;
      need.set(c, n - 1);
    }
    while (missing === 0) {
      const out = s[left]!;
      const m = need.get(out);
      if (m !== undefined) {
        if (m === 0) missing++;
        need.set(out, m + 1);
      }
      left++;
    }
    count += left;
  }
  return count;
}

const countCoveringWindowsPart: FollowUpDef = {
  title: "Count the Covering Windows",
  whatsNew: "Count every part of s that covers t, not just the shortest.",
  statement: `Return **how many** contiguous parts of \`s\` contain every character of \`t\`, including repeats. Two parts are different if they start or end at different positions.

Return \`0\` if \`t\` is empty.

**Constraints**
- 0 ≤ length of \`s\`, \`t\` ≤ 100,000
- Letters only, case-sensitive`,
  params: ["s", "t"],
  accepts: [letters, letters],
  functionName: { python: "count_covering_windows", javascript: "countCoveringWindows" },
  examples: [
    { args: ["abca", "ab"], explanation: "\"ab\", \"abc\", \"abca\" and \"bca\"." },
    { args: ["aaa", "aa"], explanation: "\"aa\" twice and \"aaa\" once." },
    { args: ["abc", "d"] },
  ],
  tests: [
    ["", "a"],
    ["a", ""],
    ["a", "a"],
    ["ab", "ba"],
    ["aAaA", "A"],
    ["xyz", "xyzz"],
    ["abcabc", "abc"],
    ["a".repeat(100000), "a"],
    ["a".repeat(100000), "a".repeat(50000)],
    [randomString(36, 100000, "abcde"), "aabce"],
  ],
  compare: "exact",
  solve: countCoveringWindows as Solve,
  expectedApproach:
    "For each right end, count the starts that work. Keep the same window and counts; after adding the right character, move the left edge forward until the window stops covering t. Every start before that left edge works for this right end, so add left to the total. O(n).",
  commonMistakes: [
    "Checking every start and end, which is O(n²) or worse.",
    "Counting only windows that are minimal on both sides.",
    "Treating a count that has gone negative (a spare character) as still missing.",
  ],
  hints: [
    "Fix where a part ends. If one start works for that end, what can you say about every earlier start?",
    "So for each end, what single number tells you how many starts work?",
    "Slide right one step at a time. While the window covers t, give back the left character and move left forward. Then left is the number of starts that work for this right end: add it to the total.",
  ],
  complexity: { time: "O(n)", space: "O(size of the alphabet)" },
  reference: {
    python: `def count_covering_windows(s, t):
    if not t:
        return 0
    need = {}
    for c in t:
        need[c] = need.get(c, 0) + 1
    missing = len(t)
    left = count = 0
    for c in s:
        if c in need:
            if need[c] > 0:
                missing -= 1
            need[c] -= 1
        while missing == 0:
            out = s[left]
            if out in need:
                if need[out] == 0:
                    missing += 1
                need[out] += 1
            left += 1
        count += left
    return count
`,
    javascript: `function countCoveringWindows(s, t) {
  if (t.length === 0) return 0;
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) || 0) + 1);
  let missing = t.length;
  let left = 0;
  let count = 0;
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    const n = need.get(c);
    if (n !== undefined) {
      if (n > 0) missing--;
      need.set(c, n - 1);
    }
    while (missing === 0) {
      const out = s[left];
      const m = need.get(out);
      if (m !== undefined) {
        if (m === 0) missing++;
        need.set(out, m + 1);
      }
      left++;
    }
    count += left;
  }
  return count;
}
`,
  },
};

export const FOLLOW_UPS: Record<string, FollowUpDef[]> = {
  "largest-number": [secondLargestPart, largestKPart],
  "pair-sum": [countPairsPart],
  "balanced-brackets": [firstUnbalancedPart],
  "longest-run": [runLengthsPart],
  "anagram-groups": [findAnagramsPart],
  "merge-bookings": [roomsNeededPart],
  "longest-unique-stretch": [longestKDistinctPart],
  "everyone-elses-product": [productsExceptNeighboursPart],
  "window-peaks": [windowSpreadsPart],
  "rainwater-wall": [largestPoolPart],
  "shortest-covering-window": [countCoveringWindowsPart],
};
