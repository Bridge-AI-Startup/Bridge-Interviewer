import type { Language, ProblemSummary, SessionDto } from "@interviewer/shared";

export interface UpNextInput {
  /** Every problem that can be started. */
  problems: ProblemSummary[];
  /** This person's interviews, newest first. */
  sessions: SessionDto[];
  /** The language chosen on the page. */
  language: Language | undefined;
  /** How many to return. Home shows three. */
  count: number;
  /** Goes up by one each time "Refresh problems" is pressed. The same round must give the same answer. */
  round: number;
}

/**
 * The problems Home suggests, best first. Home shows them in this order, by title,
 * and the first one gets the filled Start button.
 *
 * This is the one place the recommendation rules plug in: replace the body and Home
 * needs no change. What is here now is a stand-in with no rules behind it: problems
 * not tried yet, medium before easy before hard, ones in the chosen language first.
 */
export function upNext({ problems, sessions, language, count, round }: UpNextInput): ProblemSummary[] {
  const tried = new Set(sessions.flatMap((s) => (s.startedAt && s.problem ? [s.problem.id] : [])));
  const fresh = problems.filter((p) => !tried.has(p.id));
  const pool = fresh.length >= count ? fresh : problems;
  const level = { medium: 0, easy: 1, hard: 2 } as const;
  const ranked = [...pool].sort(
    (a, b) =>
      Number(!fits(a, language)) - Number(!fits(b, language)) || level[a.difficulty] - level[b.difficulty] || mix(a.id) - mix(b.id),
  );
  const from = ranked.length === 0 ? 0 : (round * count) % ranked.length;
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
