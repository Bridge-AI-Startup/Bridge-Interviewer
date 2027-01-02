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
  /** Goes up by one each time "Refresh problems" is pressed. The same round must give the same answer. */
  round: number;
}

/**
 * The problems Home suggests, best first. Home shows them in this order, by title,
 * and the first one gets the filled Start button.
 *
 * The rules are `suggest()` in `lib/suggest.ts`: this only fits them to what Home needs.
 * `suggest()` gives the same answer until an interview changes it, so "Refresh problems"
 * (round 1 and up) shows other untried problems instead, with no rules behind them.
 * Give `suggest()` a way to offer more and this can pass the round through.
 */
export function upNext({ problems, sessions, language, timeline, count, round }: UpNextInput): ProblemSummary[] {
  const ruled = suggest(problems, sessions, { language, timeline }).map((s) => s.problem);
  const tried = new Set(sessions.flatMap((s) => (s.startedAt && s.problem ? [s.problem.id] : [])));
  const others = problems.filter((p) => p.kind === "algorithm" && !ruled.includes(p));
  const fresh = others.filter((p) => !tried.has(p.id));
  const pool = fresh.length >= count ? fresh : others;
  const level = { medium: 0, easy: 1, hard: 2 } as const;
  const ranked = [...pool].sort(
    (a, b) =>
      Number(!fits(a, language)) - Number(!fits(b, language)) || level[a.difficulty] - level[b.difficulty] || mix(a.id) - mix(b.id),
  );
  if (round === 0) return [...ruled, ...ranked].slice(0, count);
  const from = ranked.length === 0 ? 0 : ((round - 1) * count) % ranked.length;
  return [...ranked.slice(from), ...ranked.slice(0, from)].slice(0, count);
}

const fits = (problem: ProblemSummary, language: Language | undefined) => !language || problem.languages.includes(language);

/** A fixed number for an id, so the order is mixed but the same on every visit. */
function mix(id: string): number {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return (n ^ (n >>> 13)) >>> 0;
}
