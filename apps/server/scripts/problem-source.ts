import type { Difficulty } from "@interviewer/shared";

/** One entry of data/problems/problems.json. */
export interface RawProblem {
  title: string;
  difficulty: string;
  description_markdown: string;
  examples: { input_output: string; explanation?: string | null }[];
  topics: string[];
  language: string;
  starter_code: string | null;
}

export interface SourceProblem {
  id: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  statement: string;
  functionName: string;
  params: { name: string; type: string }[];
  returns: string;
  examples: { args: unknown[]; expected: unknown; explanation?: string }[];
}

const PLAIN = /^(List\[)*(int|str|float|bool)\]*$/;

export const KINDS = ["plain", "driver", "ml", "sql", "lesson"] as const;
export type Kind = (typeof KINDS)[number];

/** A problem whose shape the model has to work out, with the collected text as it is. */
export interface LooseProblem {
  id: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  statement: string;
  /** Everything collected, examples included. */
  description: string;
  starter: string;
}

export const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The starter code's lines were broken at a fixed width, so it is read with all spacing removed. */
function signature(code: string) {
  const bare = code
    .replace(/"""[\s\S]*?"""/g, "")
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .join("\n");
  if (!/class\s+Solution/.test(bare)) return null;
  const defs = [...bare.matchAll(/def\s+(\w+)\s*\(([\s\S]*?)\)\s*-\s*>\s*([\s\S]*?):/g)];
  if (defs.length !== 1 || (bare.match(/\bdef\s/g) ?? []).length !== 1) return null;
  const params = defs[0]![2]!
    .replace(/\s+/g, "")
    .split(/,(?=\w+:)/)
    .filter((p) => p !== "self")
    .map((p) => ({ name: p.slice(0, p.indexOf(":")), type: p.slice(p.indexOf(":") + 1) }));
  return { functionName: defs[0]![1]!, params, returns: defs[0]![3]!.replace(/\s+/g, "") };
}

/** Undefined when it isn't an example at all, such as a drawing. Throws when it can't be read. */
export function readExample(text: string, names: string[]): { args: unknown[]; expected: unknown } | undefined {
  const parts = /(?:^|\n)\s*Input:?([\s\S]*?)\n\s*Output:?\s*([\s\S]*?)(?=\n\s*\n|\s*$)/.exec(text);
  if (!parts) return undefined;
  const input = parts[1]!;
  const found = names.map((name) => {
    const at = new RegExp(`(?:^|[\\s,])${name}\\s*=`).exec(input);
    if (!at) throw new Error(`no value for ${name}`);
    return { start: at.index, end: at.index + at[0].length };
  });
  const args = found.map(({ end }) => {
    const stop = Math.min(input.length, ...found.map((f) => f.start).filter((s) => s >= end));
    return JSON.parse(input.slice(end, stop).trim().replace(/,$/, "")) as unknown;
  });
  return { args, expected: JSON.parse(parts[2]!) as unknown };
}

/** A plain-value problem ready to be filled in, or why it can't be one yet. */
export function readProblem(raw: RawProblem): SourceProblem | { skip: string } {
  if (raw.language !== "Python") return { skip: "sql" };
  if (!raw.difficulty) return { skip: "lesson" };
  const sig = signature(raw.starter_code ?? "");
  if (!sig) return { skip: "not one function" };
  if (![...sig.params.map((p) => p.type), sig.returns].every((t) => PLAIN.test(t))) return { skip: "needs a driver" };
  const examples: SourceProblem["examples"] = [];
  for (const e of raw.examples) {
    try {
      const read = readExample(e.input_output, sig.params.map((p) => p.name));
      if (read) examples.push({ ...read, ...(e.explanation ? { explanation: e.explanation } : {}) });
    } catch (error) {
      return { skip: `unreadable example: ${(error as Error).message}` };
    }
  }
  if (examples.length === 0) return { skip: "no readable examples" };
  return {
    id: slug(raw.title),
    title: raw.title,
    difficulty: raw.difficulty.toLowerCase() as Difficulty,
    topics: raw.topics,
    statement: withoutExamples(raw.description_markdown),
    ...sig,
    examples,
  };
}

function withoutExamples(text: string): string {
  const from = text.search(/^\**Example\b/m);
  const rules = text.search(/^\**Constraints/m);
  const statement = from < 0 ? text : `${text.slice(0, from)}${rules > from ? text.slice(rules) : ""}`;
  // Captions for pictures that weren't collected.
  return statement
    .split("\n")
    .filter((line) => !/\bdiagrams?\b/i.test(line))
    .join("\n")
    // The keypad was a picture too, and the problem can't be solved without it.
    .replace("mapped to a set of characters as shown below:", "mapped to a set of characters as shown below:\n\n- 2: abc\n- 3: def\n- 4: ghi\n- 5: jkl\n- 6: mno\n- 7: pqrs\n- 8: tuv\n- 9: wxyz")
    // Three more that pointed at a picture, and one formula that was collected three times over.
    .replace("directly above it as shown:", "directly above it as shown:\n\n```\n    1\n   1 1\n  1 2 1\n 1 3 3 1\n1 4 6 4 1\n```")
    .replace("into four sub-grids as shown in the photo.", "into four equal sub-grids: top left, top right, bottom left and bottom right.")
    .replace("m×nm \\times nm×n", "`m x n`")
    .trim();
}

/** Which pass imports a problem. */
export function kindOf(raw: RawProblem): Kind {
  if (raw.language !== "Python") return "sql";
  if (!raw.difficulty) return "lesson";
  // Machine learning problems come from a course: broken formulas, video captions, earlier lessons to do first.
  if (!raw.starter_code || /\b(torch|numpy|np\.|NDArray|nn\.)/.test(raw.starter_code) || /\*Prerequisite:|\*\*Video|\\text\{/.test(raw.description_markdown)) return "ml";
  // Judged on the changed input as well as the returned value.
  if (raw.description_markdown.includes("**in-place**")) return "driver";
  return "skip" in readProblem(raw) ? "driver" : "plain";
}

export function readLoose(raw: RawProblem): LooseProblem {
  return {
    id: slug(raw.title),
    title: raw.title,
    difficulty: (raw.difficulty || "easy").toLowerCase() as Difficulty,
    topics: raw.topics,
    statement: withoutExamples(raw.description_markdown),
    description: raw.description_markdown,
    starter: raw.starter_code ?? "",
  };
}

/** Numbers and words in an expected answer that the collected text never mentions: a sign it was made up. */
export function inventedValues(expected: unknown, description: string): string[] {
  const values = (text: string) => text.match(/\d+(?:\.\d+)?|[A-Za-z]+/g) ?? [];
  const known = new Set(values(description).flatMap((v) => (/^\d/.test(v) ? [String(Number(v))] : [v.toLowerCase()])));
  const wanted = values(JSON.stringify(expected).replace(/\\[nt]/g, " ")).map((v) => (/^\d/.test(v) ? String(Number(v)) : v.toLowerCase()));
  return [...new Set(wanted)].filter((v) => !known.has(v) && !["null", "true", "false", "0", "1"].includes(v));
}
