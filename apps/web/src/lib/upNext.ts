import type { Language, ProblemSummary, ProfileDto, SessionDto } from "@interviewer/shared";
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

const fits = (problem: ProblemSummary, language: Language | undefined) => !language || problem.languages.includes(language);

/** A fixed number for an id, so the order is mixed but the same on every visit. */
function mix(id: string): number {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return (n ^ (n >>> 13)) >>> 0;
}
