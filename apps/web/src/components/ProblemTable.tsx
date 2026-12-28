import { LANGUAGE_LABELS, type Difficulty, type Language, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { useMemo, useState } from "react";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor, overallScore, scoreTone } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";

const FILTERS = ["all", "easy", "medium", "hard"] as const;
const PAGE = 50;
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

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

  return (
    <section aria-label="Problems">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">Problems</h2>
        <span className="text-sm text-ink/50">
          {solved} of {rows.length} solved
        </span>
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search by title"
          className="ml-auto w-48"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(PAGE);
          }}
        />
        <Select
          aria-label="Topic"
          className="w-44"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setLimit(PAGE);
          }}
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <div role="group" aria-label="Difficulty" className="flex rounded-lg bg-black/[.05] p-0.5">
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
                "cursor-pointer rounded-md px-3 py-1 text-[13px] transition-colors",
                filter === f ? "bg-white font-medium shadow-sm" : "text-ink/60 hover:text-ink",
              )}
            >
              {f === "all" ? "All" : DIFFICULTY_LABELS[f as Difficulty]}
            </button>
          ))}
        </div>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="label hairline border-b text-left [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-normal">
              <th>Problem</th>
              <th>Difficulty</th>
              <th>Status</th>
              <th>Parts</th>
              <th>Best</th>
              <th>Last tried</th>
              <th className="text-right">{language && `In ${LANGUAGE_LABELS[language]}`}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[.06]">
            {shown.map(({ problem, attempts, solved: done, reached, best, last }) => {
              const parts = 1 + problem.followUps.length;
              return (
                <tr key={problem.id} className="transition-colors hover:bg-black/[.02] [&>td]:px-4 [&>td]:py-2.5">
                  <td>
                    <span className="font-medium">{problem.title}</span>
                    {problem.followUps.length > 0 && (
                      <span className="ml-2 text-xs text-ink/45" title={`Follow-ups: ${problem.followUps.join(", ")}`}>
                        +{problem.followUps.length} follow-up{problem.followUps.length === 1 ? "" : "s"}
                      </span>
                    )}
                  </td>
                  <td className={cn("text-[13px]", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</td>
                  <td>
                    {done ? (
                      <span className="chip text-pass">Solved</span>
                    ) : attempts > 0 ? (
                      <span className="chip chip-hollow text-amber-700">Tried</span>
                    ) : (
                      <span className="text-ink/35">Not tried</span>
                    )}
                  </td>
                  <td className="font-mono text-xs text-ink/55">{reached > 0 ? `${reached}/${parts}` : <span className="text-ink/30">0/{parts}</span>}</td>
                  <td className="font-mono text-xs">
                    {best === null ? <span className="text-ink/30">—</span> : <b className={cn("text-[13px]", scoreTone(best))}>{best.toFixed(1)}</b>}
                  </td>
                  <td className="text-[13px] text-ink/55">{last ? dateFormat.format(new Date(last)) : <span className="text-ink/30">—</span>}</td>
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
