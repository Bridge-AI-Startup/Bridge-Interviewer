import type { Difficulty, Language } from "./modes";

/** What the browser may see about a problem. Hidden tests and hints stay on the server. */
export interface PublicProblem {
  id: string;
  title: string;
  difficulty: Difficulty;
  statement: string;
  examples: { input: string; output: string; explanation?: string }[];
  starterCode: Record<Language, string>;
}
