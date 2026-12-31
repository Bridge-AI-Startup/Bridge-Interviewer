import type { ProblemKind } from "@interviewer/shared";
import type { ProblemDef } from "./types";

interface Style {
  /** How often it comes up when nothing else decides: 0 to 1. */
  weight: number;
  topics: string[];
  kinds?: ProblemKind[];
}

/**
 * Companies whose interview style a problem can be tagged with. Hand-written, not collected data:
 * the app says "in the style of", never "asked at" (decision of 2026-12-24).
 */
export const COMPANY_STYLES: Record<string, Style> = {
  Google: { weight: 1, topics: ["Graph", "Dynamic Programming", "Union Find", "Segment Tree", "Binary Search", "Geometry"], kinds: ["ml"] },
  Amazon: { weight: 1, topics: ["Tree", "Heap (Priority Queue)", "Breadth-First Search", "Greedy", "Sorting"], kinds: ["ml", "sql", "lesson"] },
  Meta: { weight: 0.9, topics: ["Array", "String", "Binary Tree", "Two Pointers", "Prefix Sum"], kinds: ["ml", "sql"] },
  Microsoft: { weight: 0.9, topics: ["Linked List", "Matrix", "String", "Binary Tree", "Design"], kinds: ["ml", "sql", "lesson"] },
  Apple: { weight: 0.6, topics: ["Array", "Linked List", "Trie", "Bit Manipulation"], kinds: ["ml"] },
  Netflix: { weight: 0.2, topics: ["Design", "Heap (Priority Queue)", "Shortest Path", "Counting"], kinds: ["ml", "sql"] },
  Uber: { weight: 0.5, topics: ["Graph", "Shortest Path", "Breadth-First Search", "Matrix"], kinds: ["sql"] },
  Airbnb: { weight: 0.3, topics: ["Backtracking", "Sorting", "Design", "Simulation"], kinds: ["sql"] },
  DoorDash: { weight: 0.3, topics: ["Depth-First Search", "Binary Search", "Greedy", "Matrix"], kinds: ["sql"] },
  LinkedIn: { weight: 0.4, topics: ["Depth-First Search", "Hash Table", "Recursion", "Union Find"], kinds: ["sql"] },
  TikTok: { weight: 0.5, topics: ["Dynamic Programming", "Sliding Window", "Monotonic Stack"], kinds: ["ml"] },
  Pinterest: { weight: 0.2, topics: ["Matrix", "Breadth-First Search", "Trie"], kinds: ["ml"] },
  Snap: { weight: 0.2, topics: ["Breadth-First Search", "Backtracking", "String"], kinds: ["ml"] },
  Spotify: { weight: 0.2, topics: ["Hash Table", "Heap (Priority Queue)", "Counting"], kinds: ["sql"] },
  Stripe: { weight: 0.4, topics: ["Simulation", "String", "Hash Table", "Design"], kinds: ["sql"] },
  PayPal: { weight: 0.2, topics: ["String", "Hash Table", "Stack"], kinds: ["sql", "lesson"] },
  Visa: { weight: 0.2, topics: ["Array", "Counting", "Simulation"], kinds: ["sql", "lesson"] },
  "Capital One": { weight: 0.2, topics: ["Matrix", "Simulation", "Array"], kinds: ["sql", "lesson"] },
  "Goldman Sachs": { weight: 0.4, topics: ["Array", "Math", "Dynamic Programming"], kinds: ["sql"] },
  JPMorgan: { weight: 0.2, topics: ["String", "Sorting", "Math"], kinds: ["sql", "lesson"] },
  Bloomberg: { weight: 0.6, topics: ["Heap (Priority Queue)", "Stack", "Linked List", "Data Stream", "Design"], kinds: ["ml"] },
  Citadel: { weight: 0.2, topics: ["Dynamic Programming", "Math", "Probability and Statistics", "Greedy", "Monotonic Queue"] },
  "Jane Street": { weight: 0.1, topics: ["Math", "Game Theory", "Combinatorics", "Probability and Statistics", "Recursion"] },
  Databricks: { weight: 0.3, topics: ["Binary Search", "Design", "Union Find", "Prefix Sum"], kinds: ["ml", "sql"] },
  Snowflake: { weight: 0.2, topics: ["Tree", "Topological Sort", "String Matching", "Graph"], kinds: ["sql"] },
  Oracle: { weight: 0.3, topics: ["Linked List", "Stack", "Tree", "Sorting"], kinds: ["sql", "lesson"] },
  Salesforce: { weight: 0.2, topics: ["String", "Greedy", "Hash Table"], kinds: ["sql", "lesson"] },
  Adobe: { weight: 0.3, topics: ["Array", "Two Pointers", "Math"], kinds: ["ml", "lesson"] },
  Atlassian: { weight: 0.2, topics: ["Trie", "Hash Table", "Design", "Stack"], kinds: ["sql"] },
  NVIDIA: { weight: 0.3, topics: ["Bit Manipulation", "Matrix", "Divide and Conquer"], kinds: ["ml"] },
  OpenAI: { weight: 0.2, topics: ["Design", "Memoization", "Topological Sort", "Matrix"], kinds: ["ml"] },
};

/** The problems whose collected page named companies, kept to the ones above, most often named first. */
const NAMED: Record<string, string[]> = {
  "best-time-to-buy-and-sell-stock": ["Google", "Uber", "Amazon", "Goldman Sachs"],
  "binary-search": ["Amazon", "Google", "Microsoft", "Apple"],
  "climbing-stairs": ["Google", "Meta", "Amazon", "TikTok"],
  "contains-duplicate": ["Google", "Meta", "Amazon", "Microsoft"],
  "implement-trie-prefix-tree": ["Apple", "Bloomberg", "Amazon", "Goldman Sachs"],
  "insert-interval": ["Microsoft", "Meta", "Amazon", "Apple"],
  "invert-binary-tree": ["Meta", "Bloomberg", "Google", "Amazon"],
  "kth-largest-element-in-a-stream": ["Meta", "Microsoft", "Bloomberg", "Amazon"],
  "maximum-subarray": ["Apple", "Microsoft", "Goldman Sachs", "Google"],
  "minimum-index-of-a-valid-split": ["Google", "Amazon"],
  "network-delay-time": ["Amazon", "Netflix", "Bloomberg", "Meta"],
  "number-of-islands": ["LinkedIn", "Amazon", "Snap", "Goldman Sachs"],
  "reverse-linked-list": ["Oracle", "TikTok", "Microsoft", "Amazon"],
  "rotate-image": ["JPMorgan", "Apple", "Capital One", "Amazon"],
  "single-number": ["Microsoft", "Google", "Amazon", "Meta"],
  subsets: ["Amazon", "Microsoft", "Google", "TikTok"],
  "unique-paths": ["Amazon", "Goldman Sachs", "Bloomberg", "Meta"],
  "valid-palindrome": ["Apple", "Google", "Bloomberg", "Meta"],
  "valid-parentheses": ["Google", "Oracle", "Apple", "Amazon"],
};

/** The same text always gives the same number from 0 to 1, so a problem keeps its tags. */
function steady(text: string): number {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}

/** On so many problems that they say little about a company. */
const COMMON = new Set(["Array", "String"]);

/** Two to four companies whose interviews this problem resembles, closest first. */
export function companiesFor({ id, topics = [], kind = "algorithm" }: Pick<ProblemDef, "id" | "topics" | "kind">): string[] {
  if (NAMED[id]) return NAMED[id];
  return Object.entries(COMPANY_STYLES)
    .filter(([, style]) => kind === "algorithm" || style.kinds?.includes(kind))
    .map(([name, style]) => {
      const fit = style.topics.filter((t) => topics.includes(t)).reduce((sum, t) => sum + (COMMON.has(t) ? 0.4 : 1), 0);
      return { name, score: fit + style.weight + steady(`${id}:${name}`) * 1.5 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2 + Math.floor(steady(id) * 3))
    .map(({ name }) => name);
}
