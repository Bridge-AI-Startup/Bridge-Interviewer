import { getMode, LANGUAGE_LABELS, type Difficulty, type Language, type ProblemSummary, type SessionDto } from "@interviewer/shared";

export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const DIFFICULTY_TONE: Record<Difficulty, string> = { easy: "text-pass", medium: "text-amber-700", hard: "text-red-600" };

export function describeSession(session: SessionDto): string {
  const parts = [getMode(session.mode).name, session.difficulty];
  if (session.language) parts.push(LANGUAGE_LABELS[session.language]);
  return parts.join(" · ");
}

/** Colour for a 1 to 5 score. */
export const scoreTone = (score: number) => (score >= 4 ? "text-pass" : score >= 3 ? "text-amber-700" : "text-red-600");

/** The scores of a finished interview that had enough evidence to be given. */
function givenScores(session: SessionDto) {
  if (session.report.status !== "ready" || !session.report.data) return [];
  return session.report.data.scores.flatMap((s) => (s.score === null ? [] : [{ rubricId: s.rubricId, score: s.score, summary: s.summary }]));
}

/** The mean of the scores given, or null when none could be given. */
export function meanScore(scores: { score: number | null }[]): number | null {
  const given = scores.flatMap((s) => (s.score === null ? [] : [s.score]));
  return given.length === 0 ? null : given.reduce((sum, score) => sum + score, 0) / given.length;
}

export const overallScore = (session: SessionDto): number | null => meanScore(givenScores(session));

/** The lowest-scored area of one interview, when at least two areas were scored and they differ. */
export function weakestArea(session: SessionDto): { name: string; score: number } | null {
  const scores = givenScores(session);
  if (scores.length < 2) return null;
  const lowest = scores.reduce((a, b) => (b.score < a.score ? b : a));
  if (scores.every((s) => s.score === lowest.score)) return null;
  const rubric = getMode(session.mode).rubric.find((r) => r.id === lowest.rubricId);
  return { name: rubric?.name ?? lowest.rubricId, score: lowest.score };
}

/** How long the interview ran, in whole minutes (at least 1), or null if it never ran to an end. */
export function lengthMinutes(session: SessionDto): number | null {
  if (!session.startedAt || !session.endedAt) return null;
  return Math.max(1, Math.round((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60_000));
}

export interface AreaProgress {
  id: string;
  name: string;
  description: string;
  /** Mean over the interviews that scored this area, newest first, or null when none has. */
  average: number | null;
  /** How many interviews scored it. */
  count: number;
  /** What the newest report said about it. */
  latest: string | null;
}

/** Each feedback area of a mode across all of someone's interviews. `sessions` is newest first. */
export function progressByArea(sessions: SessionDto[], modeId: SessionDto["mode"]): AreaProgress[] {
  const scored = sessions.filter((s) => s.mode === modeId).map(givenScores);
  return getMode(modeId).rubric.map((r) => {
    const mine = scored.flatMap((scores) => scores.filter((s) => s.rubricId === r.id));
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      average: mine.length === 0 ? null : mine.reduce((sum, s) => sum + s.score, 0) / mine.length,
      count: mine.length,
      latest: mine[0]?.summary ?? null,
    };
  });
}

/** The chosen language, or the first one the problem can be solved in. */
export const languageFor = (problem: ProblemSummary, chosen: Language | undefined): Language =>
  chosen && problem.languages.includes(chosen) ? chosen : problem.languages[0]!;
