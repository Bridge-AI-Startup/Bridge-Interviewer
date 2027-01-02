import type { Language, ProblemSummary, ProfileDto, SessionDto } from "@interviewer/shared";
import { BUNDLES, CORE } from "./bundles";
import { suggest } from "./suggest";

export interface UpNextInput {
  /** Every problem that can be started. */
  problems: ProblemSummary[];
  /** This person's interviews, newest first. */
  sessions: SessionDto[];
  /** The language chosen on the page. */
  language: Language | undefined;
  /** How soon their interviews are, from account setup. */
  timeline?: ProfileDto["timeline"];
  /** How many to return. Home shows three. */
  count: number;
}

/**
 * The problems Home suggests, best first. Home shows them in this order, by title,
 * and the first one gets the filled Start button.
 *
 * The rules are `suggest()` in `lib/suggest.ts`: this only fits them to what Home needs.
 * When the rules give fewer than `count`, untried problems fill the rest, with no rules behind them.
 */
export function upNext({ problems, sessions, language, timeline, count }: UpNextInput): ProblemSummary[] {
  const ruled = suggest(problems, sessions, { language, timeline }).map((s) => s.problem);
  if (ruled.length >= count) return ruled.slice(0, count);
  const tried = new Set(sessions.flatMap((s) => (s.startedAt && s.problem ? [s.problem.id] : [])));
  const others = problems.filter((p) => p.kind === "algorithm" && !ruled.includes(p));
  const fresh = others.filter((p) => !tried.has(p.id));
  const level = { medium: 0, easy: 1, hard: 2 } as const;
  const filler = [...(fresh.length >= count ? fresh : others)].sort(
    (a, b) =>
      Number(!fits(a, language)) - Number(!fits(b, language)) || level[a.difficulty] - level[b.difficulty] || mix(a.id) - mix(b.id),
  );
  return [...ruled, ...filler].slice(0, count);
}

/** How many Home shows. The Problems page starts its list with the same ones. */
export const SUGGESTED = 3;
const FIRST = BUNDLES.find((b) => b.id === "core")?.first ?? [];

/**
 * Every problem in the order we would recommend it: Home's suggestions first, so the two pages agree,
 * then what this person hasn't tried, then what they tried and didn't solve, and what they solved last.
 * Within each: ones in their language, coding problems before SQL, machine learning and lessons,
 * the well-known ones in the order to meet them, medium before easy before hard.
 */
export function recommended(input: Omit<UpNextInput, "count">): ProblemSummary[] {
  const { problems, sessions, language } = input;
  const top = upNext({ ...input, count: SUGGESTED });
  const tried = new Set<string>();
  const solved = new Set<string>();
  for (const s of sessions) {
    if (!s.startedAt || !s.problem) continue;
    tried.add(s.problem.id);
    if (s.parts[0]?.passed) solved.add(s.problem.id);
  }
  const level = { medium: 0, easy: 1, hard: 2 } as const;
  const known = (p: ProblemSummary) => (FIRST.includes(p.id) ? FIRST.indexOf(p.id) : CORE.includes(p.id) ? FIRST.length + CORE.indexOf(p.id) : Infinity);
  const key = (p: ProblemSummary) => [solved.has(p.id) ? 2 : tried.has(p.id) ? 1 : 0, Number(!fits(p, language)), Number(p.kind !== "algorithm"), known(p), level[p.difficulty], mix(p.id)];
  const keys = new Map(problems.filter((p) => !top.includes(p)).map((p) => [p, key(p)]));
  const rest = [...keys.keys()].sort((a, b) => {
    const x = keys.get(a)!;
    const y = keys.get(b)!;
    const at = x.findIndex((value, i) => value !== y[i]);
    return at < 0 ? 0 : x[at]! < y[at]! ? -1 : 1;
  });
  return [...top, ...rest];
}

const fits = (problem: ProblemSummary, language: Language | undefined) => !language || problem.languages.includes(language);

/** A fixed number for an id, so the order is mixed but the same on every visit. */
function mix(id: string): number {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return (n ^ (n >>> 13)) >>> 0;
}
