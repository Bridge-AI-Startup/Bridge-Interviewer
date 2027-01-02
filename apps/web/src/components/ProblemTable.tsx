import { LANGUAGE_LABELS, type Difficulty, type Language, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { useMemo, useState } from "react";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor, overallScore } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { TopicArt } from "./ProblemArt";
import { Button } from "./ui/button";
import { Input } from "./ui/field";

const FILTERS = ["all", "easy", "medium", "hard"] as const;
const PAGE = 50;
const TOPICS_SHOWN = 8;

interface Row {
  problem: ProblemSummary;
  attempts: number;
  solved: boolean;
  /** The furthest part reached, counting from 1, or 0 if never tried. */
  reached: number;
  best: number | null;
  last: string | null;
}

/** Every problem, with what this person has done on each. `sessions` is newest first. */
export function ProblemTable({
  problems,
  sessions,
  language,
  starting,
  onStart,
}: {
  problems: ProblemSummary[];
  sessions: SessionDto[];
  language: Language | undefined;
  starting: boolean;
  onStart: (problem: ProblemSummary) => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [allTopics, setAllTopics] = useState(false);
  const [topicSearch, setTopicSearch] = useState("");
  // Every topic with how many problems carry it, most common first.
  const tally = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of problems) for (const t of p.topics) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  }, [problems]);
  // The tiles: the most common topics, or every topic once opened, or the ones the topic search finds.
  const topicWanted = topicSearch.trim().toLowerCase();
  const wide = allTopics || topicWanted !== "";
  const tiles = topicWanted
    ? tally.filter(([t]) => t.toLowerCase().includes(topicWanted))
    : allTopics
      ? tally
      : [...tally.slice(0, TOPICS_SHOWN), ...tally.slice(TOPICS_SHOWN).filter(([t]) => t === topic)];
  const pickTopic = (t: string) => {
    setTopic(topic === t ? "" : t);
    setLimit(PAGE);
  };

  const rows = useMemo<Row[]>(
    () =>
      problems.map((problem) => {
        const mine = sessions.filter((s) => s.problem?.id === problem.id && s.startedAt);
        const scores = mine.flatMap((s) => overallScore(s) ?? []);
        return {
          problem,
          attempts: mine.length,
          solved: mine.some((s) => s.parts[0]?.passed),
          reached: mine.reduce((most, s) => Math.max(most, s.partIndex + 1), 0),
          best: scores.length > 0 ? Math.max(...scores) : null,
          last: mine[0]?.startedAt ?? null,
        };
      }),
    [problems, sessions],
  );
  const wanted = search.trim().toLowerCase();
  const found = rows.filter(
    ({ problem }) =>
      (filter === "all" || problem.difficulty === filter) && (!topic || problem.topics.includes(topic)) && problem.title.toLowerCase().includes(wanted),
  );
  const shown = found.slice(0, limit);
  const solved = rows.filter((r) => r.solved).length;

  const counts = { all: rows.length, easy: 0, medium: 0, hard: 0 };
  for (const { problem } of rows) counts[problem.difficulty]++;

  return (
    <section aria-label="Problems">
      {/* The ink band: how many there are at each level, which is also the level filter. */}
      <div className="flex flex-col gap-1 rounded-[14px] bg-[#1f1f1c] p-2 text-white sm:flex-row sm:items-stretch sm:gap-2">
        <div role="group" aria-label="Difficulty" className="grid min-w-0 flex-1 grid-cols-2 gap-1 sm:flex">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setLimit(PAGE);
              }}
              className={cn(
                "flex min-w-0 flex-1 cursor-pointer flex-col items-start rounded-[10px] px-4 py-3 text-left transition-colors",
                filter === f ? "bg-accent text-ink" : "text-white hover:bg-white/[.07]",
              )}
            >
              <span className="font-display text-[26px] leading-none tracking-[-.02em]">{counts[f].toLocaleString()}</span>
              <span className={cn("mt-1.5 font-label text-[11px] uppercase tracking-[.6px]", filter === f ? "text-ink/70" : "text-white/55")}>
                {f === "all" ? "All problems" : DIFFICULTY_LABELS[f as Difficulty]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-baseline gap-2.5 px-4 py-2 sm:flex-col sm:items-end sm:justify-center sm:gap-0 sm:text-right">
          <span className="font-display text-[26px] leading-none tracking-[-.02em]">{solved}</span>
          <span className="mt-1.5 font-label text-[11px] uppercase tracking-[.6px] text-white/55">Solved by you</span>
        </div>
      </div>

      <div className="mb-3 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search by title"
          className="w-full sm:w-72"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(PAGE);
          }}
        />
        <p className="text-sm text-ink/55" aria-live="polite">
          {found.length.toLocaleString()} {found.length === 1 ? "problem" : "problems"}
          {topic && (
            <>
              {" in "}
              <button
                type="button"
                aria-label={`Clear topic: ${topic}`}
                className="mark-lime cursor-pointer font-medium"
                onClick={() => {
                  setTopic("");
                  setLimit(PAGE);
                }}
              >
                {topic} ×
              </button>
            </>
          )}
        </p>
      </div>

      {/* One topic at a time, each a picture tile. The biggest show first; the rest open or can be searched. */}
      <div role="group" aria-label="Topic" className="mb-5">
        <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="label">Topics</span>
          <Input
            type="search"
            aria-label="Search topics"
            placeholder={`Find a topic, ${tally.length} in all`}
            className="h-9 w-full text-[13px] sm:w-60"
            value={topicSearch}
            onChange={(e) => setTopicSearch(e.target.value)}
          />
          {!topicWanted && tally.length > TOPICS_SHOWN && (
            <button
              type="button"
              aria-expanded={allTopics}
              onClick={() => setAllTopics(!allTopics)}
              className="ml-auto cursor-pointer text-[13px] font-medium underline underline-offset-4 hover:text-black"
            >
              {allTopics ? "Show fewer" : `Show all ${tally.length}`}
            </button>
          )}
        </div>
        <div
          className={cn(
            "gap-2 sm:grid sm:grid-cols-4 lg:grid-cols-8",
            wide ? "grid grid-cols-2" : "-mx-6 flex overflow-x-auto px-6 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0",
          )}
        >
          {tiles.map(([t, n]) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              title={t}
              onClick={() => pickTopic(t)}
              className={cn(
                "flex min-w-0 cursor-pointer flex-col rounded-[12px] border p-2.5 text-left transition-colors",
                !wide && "w-[128px] flex-none sm:w-auto",
                topic === t
                  ? "border-[#1f1f1c] bg-[#1f1f1c] text-white [--bg:#1f1f1c]"
                  : "border-black/[.08] bg-white text-ink [--bg:#fff] hover:border-ink/45",
              )}
            >
              <TopicArt topic={t} className="w-full px-1" />
              <span className="mt-2 truncate text-[13px] font-medium">{t}</span>
              <span className={cn("font-mono text-[11px]", topic === t ? "text-white/55" : "text-ink/45")}>
                {n} {n === 1 ? "problem" : "problems"}
              </span>
            </button>
          ))}
        </div>
        {tiles.length === 0 && <p className="py-3 text-sm text-ink/50">No topic matches "{topicSearch.trim()}".</p>}
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="label hairline border-b text-left [&>th]:px-5 [&>th]:py-2.5 [&>th]:font-normal">
              <th>Problem</th>
              <th>Level</th>
              <th>You</th>
              <th className="text-right">{language && `In ${LANGUAGE_LABELS[language]}`}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[.06]">
            {shown.map(({ problem, attempts, solved: done, reached, best }) => {
              const parts = 1 + problem.followUps.length;
              return (
                <tr key={problem.id} className="transition-colors hover:bg-black/[.02] [&>td]:px-5 [&>td]:py-3">
                  <td>
                    <span className="block text-[15px] font-medium">{problem.title}</span>
                    <span className="mt-0.5 block text-xs text-ink/50" title={problem.followUps.length > 0 ? `Follow-ups: ${problem.followUps.join(", ")}` : undefined}>
                      {[...problem.topics.slice(0, 3), problem.followUps.length > 0 && `${problem.followUps.length} follow-up${problem.followUps.length === 1 ? "" : "s"}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                  <td className={cn("label whitespace-nowrap", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</td>
                  <td className="whitespace-nowrap">
                    {attempts === 0 ? (
                      <span className="text-ink/30">—</span>
                    ) : (
                      <span className="flex items-center gap-2">
                        {best !== null && <b className="mark-lime font-mono text-xs font-medium">{best.toFixed(1)}</b>}
                        <span className={cn("text-[13px]", done ? "text-pass" : "text-ink/55")}>{done ? "Solved" : `Tried, part ${reached} of ${parts}`}</span>
                      </span>
                    )}
                  </td>
                  <td className="text-right">
                    {languageFor(problem, language) !== language && (
                      <span className="mr-2 whitespace-nowrap text-xs text-ink/50">{LANGUAGE_LABELS[languageFor(problem, language)]} only</span>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={starting}
                      aria-label={`${attempts > 0 ? "Practice again" : "Start"}: ${problem.title}`}
                      onClick={() => onStart(problem)}
                    >
                      {attempts > 0 ? "Again" : "Start"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {found.length === 0 && <p className="px-4 py-6 text-center text-sm text-ink/50">No problems match.</p>}
      </div>
      {found.length > shown.length && (
        <div className="mt-3 flex items-center justify-center gap-3 text-sm text-ink/50">
          Showing {shown.length} of {found.length}
          <Button size="sm" variant="outline" onClick={() => setLimit(limit + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </section>
  );
}
