import { LANGUAGE_LABELS, type Difficulty, type Language, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { useMemo, useState } from "react";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor, overallScore } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";

const FILTERS = ["all", "easy", "medium", "hard"] as const;
const PAGE = 50;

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
  const topics = useMemo(() => [...new Set(problems.flatMap((p) => p.topics))].sort(), [problems]);
  // The topics most problems carry, as buttons. The rest stay in a list.
  const common = useMemo(() => {
    const tally = new Map<string, number>();
    for (const p of problems) for (const t of p.topics) tally.set(t, (tally.get(t) ?? 0) + 1);
    return [...tally].sort((x, y) => y[1] - x[1]).slice(0, 7).map(([t]) => t);
  }, [problems]);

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

      <div className="mb-3 mt-4 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search by title"
          className="w-full sm:w-64"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(PAGE);
          }}
        />
        <div role="group" aria-label="Topic" className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {common.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              onClick={() => {
                setTopic(topic === t ? "" : t);
                setLimit(PAGE);
              }}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1.5 text-[13px] transition-colors",
                topic === t ? "border-ink bg-ink text-white" : "border-black/12 bg-white text-ink/70 hover:border-ink/50 hover:text-ink",
              )}
            >
              {t}
            </button>
          ))}
          <Select
            aria-label="More topics"
            className={cn("h-[34px] w-36 rounded-full text-[13px]", topic && !common.includes(topic) && "border-ink")}
            value={common.includes(topic) ? "" : topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setLimit(PAGE);
            }}
          >
            <option value="">More topics</option>
            {topics
              .filter((t) => !common.includes(t))
              .map((t) => (
                <option key={t}>{t}</option>
              ))}
          </Select>
        </div>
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
