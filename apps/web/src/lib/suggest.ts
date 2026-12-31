import { DIFFICULTIES, type Difficulty, type Language, type ProblemSummary, type ProfileDto, type SessionDto } from "@interviewer/shared";
import { CORE } from "./bundles";
import { DIFFICULTY_LABELS, overallScore } from "./sessions";

export interface Suggestion {
  kind: "next" | "retry" | "new";
  problem: ProblemSummary;
  topic: string;
  reason: string;
}

/** The topics worth covering, in the order to first meet them. */
const TOPICS = [
  "Hash Table", "Two Pointers", "Sliding Window", "Stack", "Binary Search", "Linked List", "Tree", "Breadth-First Search",
  "Dynamic Programming", "Heap (Priority Queue)", "Backtracking", "Graph", "Greedy", "Trie", "Union Find",
];
const RETRY_AFTER_INTERVIEWS = 3;
const RETRY_AFTER_MS = 7 * 24 * 60 * 60_000;
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

const rank = (d: Difficulty) => DIFFICULTIES.indexOf(d);
const step = (d: Difficulty, by: number): Difficulty => DIFFICULTIES[Math.min(Math.max(rank(d) + by, 0), DIFFICULTIES.length - 1)]!;
const coreIndex = (p: ProblemSummary) => (CORE.includes(p.id) ? CORE.indexOf(p.id) : CORE.length);

/** Up to three problems to do next, best first, each with a reason that is true of this person's own interviews. `sessions` is newest first. */
export function suggest(
  problems: ProblemSummary[],
  sessions: SessionDto[],
  { language, timeline }: { language: Language | undefined; timeline?: ProfileDto["timeline"] },
  now = Date.now(),
): Suggestion[] {
  const byId = new Map(problems.map((p) => [p.id, p]));
  const usable = problems.filter((p) => p.kind === "algorithm" && (!language || p.languages.includes(language)));
  const seen = new Set(sessions.flatMap((s) => (s.startedAt && s.problem ? [s.problem.id] : [])));
  const done = sessions.flatMap((s) => {
    const problem = s.problem && byId.get(s.problem.id);
    return s.status === "completed" && problem?.kind === "algorithm" ? [{ session: s, problem, passed: Boolean(s.parts[0]?.passed) }] : [];
  });
  const solved = new Set(done.flatMap((d) => (d.passed ? [d.problem.id] : [])));
  const latest = done[0];
  const aced = latest
    ? latest.session.parts.length === 1 + latest.problem.followUps.length && latest.session.parts.every((p) => p.passed) && (overallScore(latest.session) ?? 0) >= 4
    : false;
  const level = !latest ? "medium" : aced ? step(latest.problem.difficulty, 1) : !latest.passed ? step(latest.problem.difficulty, -1) : latest.problem.difficulty;

  const found: Suggestion[] = [];
  /** The best unseen problem on a topic (or any). `famous`: a well-known one beats one at the exact level. */
  const pick = (topic: string | null, famous = timeline === "two-weeks") => {
    const off = (p: ProblemSummary) => Math.abs(rank(p.difficulty) - rank(level));
    const unknown = (p: ProblemSummary) => Number(!CORE.includes(p.id));
    return usable
      .filter((p) => !seen.has(p.id) && p.topics.length > 0 && (!topic || p.topics.includes(topic)) && !found.some((f) => f.problem.id === p.id))
      .sort((a, b) => (famous ? unknown(a) - unknown(b) || off(a) - off(b) : off(a) - off(b) || unknown(a) - unknown(b)) || coreIndex(a) - coreIndex(b))[0];
  };

  const times = (topic: string) => done.filter((d) => d.problem.topics.includes(topic)).length;
  const tried = TOPICS.filter((t) => times(t) > 0).sort((a, b) => times(a) - times(b));
  const untried = TOPICS.filter((t) => times(t) === 0);

  // The newest problem they got stuck on, unless they have since solved it or another on the same topic.
  // In the problem's own order: its main topic comes first.
  const topicOf = (p: ProblemSummary) => p.topics.find((t) => TOPICS.includes(t)) ?? p.topics[0] ?? null;
  const stuck = done.find((d, i) => {
    const topic = topicOf(d.problem);
    return !d.passed && !solved.has(d.problem.id) && topic && !done.slice(0, i).some((later) => later.passed && later.problem.topics.includes(topic));
  });

  const wanted = stuck ? topicOf(stuck.problem) : latest ? (tried[0] ?? untried[0]!) : untried.shift()!;
  const next = pick(wanted) ?? pick(null);
  if (next) {
    const topic = wanted && next.topics.includes(wanted) ? wanted : next.topics[0]!;
    const compared = stuck && rank(next.difficulty) < rank(stuck.problem.difficulty) ? "an easier" : "another";
    const count = times(topic);
    let reason: string;
    if (!latest) reason = `A ${DIFFICULTY_LABELS[next.difficulty].toLowerCase()} problem to start with. How it goes sets what comes next.`;
    else if (stuck && topic === wanted) reason = `You got stuck on part 1 of ${stuck.problem.title}, so here's ${compared} ${topic} problem.`;
    else if (aced && rank(next.difficulty) > rank(latest.problem.difficulty)) reason = `You passed every part of ${latest.problem.title}, so here's a harder one.`;
    else if (count > 0) reason = `You've done ${count} ${topic} ${count === 1 ? "problem" : "problems"} so far. Here's another.`;
    else reason = `You haven't tried ${topic} yet.`;
    found.push({ kind: "next", problem: next, topic, reason });
  }

  const retry = done.find(({ session, problem, passed }, i) => {
    // Its newest attempt only, so an older one can't make a fresh failure look rested.
    if (passed || solved.has(problem.id) || done.findIndex((d) => d.problem.id === problem.id) !== i || !usable.includes(problem)) return false;
    return i >= RETRY_AFTER_INTERVIEWS || now - new Date(session.endedAt ?? session.createdAt).getTime() >= RETRY_AFTER_MS;
  });
  if (retry) {
    const when = dateFormat.format(new Date(retry.session.endedAt ?? retry.session.createdAt));
    found.push({ kind: "retry", problem: retry.problem, topic: topicOf(retry.problem) ?? "", reason: `You didn't pass this on ${when}. Worth another go.` });
  }

  for (const topic of untried) {
    if (found.length >= 3) break;
    // One problem can cover two of these topics: don't call the second one new.
    if (found.some((f) => f.problem.topics.includes(topic))) continue;
    const problem = pick(topic, true);
    if (problem) found.push({ kind: "new", problem, topic, reason: `You haven't tried ${topic} yet.` });
  }
  return found;
}
