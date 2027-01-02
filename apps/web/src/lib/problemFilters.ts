import { DIFFICULTIES, type ProblemKind, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { BUNDLES, idsIn } from "./bundles";
import { overallScore } from "./sessions";

export const KIND_LABELS: Record<ProblemKind, string> = { algorithm: "Algorithms", sql: "SQL", ml: "Machine learning", lesson: "Python basics" };
export const STATUS_LABELS = { new: "Not tried", tried: "Tried", solved: "Solved" } as const;
export type Status = keyof typeof STATUS_LABELS;
export const SORTS = { default: "Default order", title: "Title", difficulty: "Difficulty", last: "Last tried" } as const;
export type Sort = keyof typeof SORTS;

/** A problem and what this person has done on it. */
export interface Row {
  problem: ProblemSummary;
  status: Status;
  attempts: number;
  /** The furthest part reached, counting from 1, or 0 if never tried. */
  reached: number;
  best: number | null;
  last: string | null;
}

/** `sessions` is newest first. */
export function toRows(problems: ProblemSummary[], sessions: SessionDto[]): Row[] {
  const byProblem = new Map<string, SessionDto[]>();
  for (const s of sessions) if (s.problem && s.startedAt) byProblem.set(s.problem.id, [...(byProblem.get(s.problem.id) ?? []), s]);
  return problems.map((problem) => {
    const mine = byProblem.get(problem.id) ?? [];
    const scores = mine.flatMap((s) => overallScore(s) ?? []);
    return {
      problem,
      status: mine.some((s) => s.parts[0]?.passed) ? "solved" : mine.length > 0 ? "tried" : "new",
      attempts: mine.length,
      reached: mine.reduce((most, s) => Math.max(most, s.partIndex + 1), 0),
      best: scores.length > 0 ? Math.max(...scores) : null,
      last: mine[0]?.startedAt ?? null,
    };
  });
}

/** The filters that take several choices, by their name in the address. */
export const MULTI = ["difficulty", "status", "topic", "style", "type", "language"] as const;
export type Multi = (typeof MULTI)[number];

const valuesOf: Record<Multi, (row: Row) => string[]> = {
  difficulty: (r) => [r.problem.difficulty],
  status: (r) => [r.status],
  topic: (r) => r.problem.topics,
  style: (r) => r.problem.companies,
  type: (r) => [r.problem.kind],
  language: (r) => r.problem.languages,
};

/** How many problems each choice of a filter covers. */
export function choices(rows: Row[], filter: Multi): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) for (const value of valuesOf[filter](row)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

export const readSort = (params: URLSearchParams): Sort => {
  const sort = params.get("sort") ?? "";
  return Object.hasOwn(SORTS, sort) ? (sort as Sort) : "default";
};

/** The rows the address asks for. Choices within a filter are "any of"; filters add up. */
export function filterRows(rows: Row[], params: URLSearchParams): Row[] {
  const search = (params.get("q") ?? "").trim().toLowerCase();
  const bundle = BUNDLES.find((b) => b.id === params.get("bundle"));
  const inBundle = bundle && idsIn(bundle, params.get("first"));
  const chosen = MULTI.map((filter) => ({ filter, values: params.getAll(filter) })).filter((c) => c.values.length > 0);
  const found = rows.filter(
    (row) =>
      row.problem.title.toLowerCase().includes(search) &&
      (!inBundle || inBundle.includes(row.problem.id)) &&
      (!params.has("followups") || row.problem.followUps.length > 0) &&
      chosen.every(({ filter, values }) => valuesOf[filter](row).some((v) => values.includes(v))),
  );
  const sort = readSort(params);
  if (sort === "title") return found.sort((a, b) => a.problem.title.localeCompare(b.problem.title));
  if (sort === "difficulty") return found.sort((a, b) => DIFFICULTIES.indexOf(a.problem.difficulty) - DIFFICULTIES.indexOf(b.problem.difficulty));
  if (sort === "last") return found.sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""));
  if (inBundle) return found.sort((a, b) => inBundle.indexOf(a.problem.id) - inBundle.indexOf(b.problem.id));
  return found;
}

/** The address with one choice added, or taken away if it was there. */
export function toggle(params: URLSearchParams, name: string, value: string): URLSearchParams {
  const next = new URLSearchParams(params);
  if (params.has(name, value)) next.delete(name, value);
  else next.append(name, value);
  return next;
}

/** The address with one value set, or removed when empty. */
export function put(params: URLSearchParams, name: string, value: string): URLSearchParams {
  const next = new URLSearchParams(params);
  if (value) next.set(name, value);
  else next.delete(name);
  return next;
}
