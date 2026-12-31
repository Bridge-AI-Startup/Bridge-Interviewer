import type { Difficulty, Language } from "./modes";

/** One part of a problem, as the browser may see it. Hidden tests and hints stay on the server. */
export interface PublicPart {
  /** 0 for the problem itself, 1 for its first follow-up, and so on. */
  index: number;
  title: string;
  /** For a follow-up: one line saying what changed from the part before. */
  whatsNew: string | null;
  statement: string;
  examples: { input: string; output: string; explanation?: string }[];
  /** The function this part asks for, in the interview's language. */
  functionName: string;
  /** What the function takes, each with the first example's value: where a custom test starts. Empty when it takes none. */
  inputs: { name: string; example: string }[];
  starterCode: Partial<Record<Language, string>>;
}

/** What the browser may see about a problem: only the parts reached so far. */
export interface PublicProblem {
  id: string;
  title: string;
  difficulty: Difficulty;
  statement: string;
  examples: { input: string; output: string; explanation?: string }[];
  starterCode: Partial<Record<Language, string>>;
  /** Parts reached so far, in order. The last one is the current part. */
  parts: PublicPart[];
}

/** Anything but "algorithm" is only started by choosing it. */
export type ProblemKind = "algorithm" | "ml" | "sql" | "lesson";

/** One line of the problem list: what anyone may see before an interview starts. */
export interface ProblemSummary {
  id: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  kind: ProblemKind;
  /** Companies whose interview style it resembles, closest first. Our own match, not reports of what was asked. */
  companies: string[];
  /** What it can be solved in. */
  languages: Language[];
  /** Titles of its prepared follow-up parts, in order. */
  followUps: string[];
}
