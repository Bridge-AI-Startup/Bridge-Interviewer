import { DIFFICULTIES, LANGUAGE_LABELS, type Language, type ProblemSummary } from "@interviewer/shared";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { BUNDLES } from "@/lib/bundles";
import { choices, filterRows, KIND_LABELS, put, readSort, SORTS, STATUS_LABELS, toggle, type Multi, type Row } from "@/lib/problemFilters";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { FilterMenu } from "./FilterMenu";
import { TopicArt } from "./ProblemArt";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";

const PAGE = 50;
const TOPICS_SHOWN = 8;

/** The filters that open as a list of checkboxes. Difficulty is the band above them and topics are the tiles below. */
const MENUS = ["status", "style", "type", "language"] as const satisfies readonly Multi[];
const NAMES: Record<Multi, string> = { difficulty: "Difficulty", status: "Status", topic: "Topics", style: "Style of", type: "Type", language: "Language" };
/** Filters whose choices have a set order and wording. The others list their choices by how many problems each covers. */
const FIXED: Partial<Record<Multi, Record<string, string>>> = { difficulty: DIFFICULTY_LABELS, status: STATUS_LABELS, type: KIND_LABELS, language: LANGUAGE_LABELS };
const labelOf = (filter: Multi, value: string) => FIXED[filter]?.[value] ?? value;
const SHOWN_AS_CHIPS: readonly Multi[] = ["difficulty", "status", "topic", "style", "type", "language"];

type Change = (next: URLSearchParams, replace?: boolean) => void;

/** Every problem, narrowed and sorted by what the address says. */
export function ProblemTable({
  rows,
  params,
  onChange,
  language,
  starting,
  onStart,
}: {
  rows: Row[];
  params: URLSearchParams;
  onChange: Change;
  language: Language;
  starting: boolean;
  onStart: (problem: ProblemSummary) => void;
}) {
  const found = useMemo(() => filterRows(rows, params), [rows, params]);
  const bundle = BUNDLES.find((b) => b.id === params.get("bundle"));
  const menus = useMemo(
    () =>
      MENUS.map((filter) => {
        const counts = choices(rows, filter);
        const values = FIXED[filter] ? Object.keys(FIXED[filter]) : [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
        return { filter, options: values.map((value) => ({ value, label: labelOf(filter, value), count: counts.get(value) ?? 0 })).filter((o) => o.count > 0 || filter === "status") };
      }),
    [rows],
  );
  const levels = useMemo(() => choices(rows, "difficulty"), [rows]);
  const solved = rows.filter((r) => r.status === "solved").length;
  const levelsChosen = params.getAll("difficulty");
  const noLevel = new URLSearchParams(params);
  noLevel.delete("difficulty");

  const chips = [
    ...(bundle ? [{ label: bundle.name, next: put(params, "bundle", "") }] : []),
    ...SHOWN_AS_CHIPS.flatMap((filter) =>
      params.getAll(filter).map((value) => ({ label: filter === "style" ? `Style of ${value}` : labelOf(filter, value), next: toggle(params, filter, value) })),
    ),
    ...(params.has("followups") ? [{ label: "Has follow-ups", next: put(params, "followups", "") }] : []),
  ];

  return (
    <div>
      {/* The ink band: how many there are at each level, which is also the level filter. */}
      <div className="flex flex-col gap-1 rounded-[14px] bg-[#1f1f1c] p-2 text-white sm:flex-row sm:items-stretch sm:gap-2">
        <div role="group" aria-label="Difficulty" className="grid min-w-0 flex-1 grid-cols-2 gap-1 sm:flex">
          <Level count={rows.length} name="All problems" pressed={levelsChosen.length === 0} onClick={() => onChange(noLevel)} />
          {DIFFICULTIES.map((d) => (
            <Level key={d} count={levels.get(d) ?? 0} name={DIFFICULTY_LABELS[d]} pressed={levelsChosen.includes(d)} onClick={() => onChange(toggle(params, "difficulty", d))} />
          ))}
        </div>
        <div className="flex items-baseline gap-2.5 px-4 py-2 sm:flex-col sm:items-end sm:justify-center sm:gap-0 sm:text-right">
          <span className="font-display text-[26px] leading-none tracking-[-.02em]">{solved}</span>
          <span className="mt-1.5 font-label text-[11px] uppercase tracking-[.6px] text-white/55">Solved by you</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search by title"
          className="h-9 w-full sm:w-64"
          value={params.get("q") ?? ""}
          onChange={(e) => onChange(put(params, "q", e.target.value), true)}
        />
        {menus.map(({ filter, options }) =>
          options.length === 0 ? null : (
            <FilterMenu
              key={filter}
              name={NAMES[filter]}
              options={options}
              chosen={params.getAll(filter)}
              onToggle={(value) => onChange(toggle(params, filter, value))}
              note={filter === "style" ? "Our match by topic and difficulty. Not confirmed interview questions." : undefined}
            />
          ),
        )}
        <label className="flex h-9 cursor-pointer items-center gap-2 px-1 text-sm">
          <input type="checkbox" className="size-4 accent-ink" checked={params.has("followups")} onChange={(e) => onChange(put(params, "followups", e.target.checked ? "1" : ""))} />
          Has follow-ups
        </label>
      </div>

      <Topics rows={rows} chosen={params.getAll("topic")} onToggle={(topic) => onChange(toggle(params, "topic", topic))} />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span role="status" className="text-sm text-ink/60">
          {found.length.toLocaleString()} {found.length === 1 ? "problem" : "problems"}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            aria-label={`Remove filter: ${chip.label}`}
            onClick={() => onChange(chip.next)}
            className="mark-lime flex cursor-pointer items-center gap-1 text-[13px] font-medium"
          >
            {chip.label}
            <X className="size-3.5" aria-hidden />
          </button>
        ))}
        {(chips.length > 0 || params.has("q")) && (
          <button type="button" className="cursor-pointer px-1 text-[13px] text-ink/60 underline underline-offset-2 hover:text-ink" onClick={() => onChange(new URLSearchParams())}>
            Clear all
          </button>
        )}
        <Select
          aria-label="Sort by"
          className="ml-auto h-9 w-40"
          value={readSort(params)}
          onChange={(e) => onChange(put(params, "sort", e.target.value === "default" ? "" : e.target.value))}
        >
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      {/* A new search starts again from the first page. */}
      <List key={params.toString()} found={found} styles={params.getAll("style")} language={language} starting={starting} onStart={onStart} />
    </div>
  );
}

function Level({ count, name, pressed, onClick }: { count: number; name: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-1 cursor-pointer flex-col items-start rounded-[10px] px-4 py-3 text-left transition-colors",
        pressed ? "bg-accent text-ink" : "text-white hover:bg-white/[.07]",
      )}
    >
      <span className="font-display text-[26px] leading-none tracking-[-.02em]">{count.toLocaleString()}</span>
      <span className={cn("mt-1.5 font-label text-[11px] uppercase tracking-[.6px]", pressed ? "text-ink/70" : "text-white/55")}>{name}</span>
    </button>
  );
}

/** Each topic as a picture tile. The biggest show first; the rest open or can be searched. Several can be chosen. */
function Topics({ rows, chosen, onToggle }: { rows: Row[]; chosen: string[]; onToggle: (topic: string) => void }) {
  const [all, setAll] = useState(false);
  const [search, setSearch] = useState("");
  // Every topic with how many problems carry it, most common first.
  const tally = useMemo(() => [...choices(rows, "topic")].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])), [rows]);
  const wanted = search.trim().toLowerCase();
  const wide = all || wanted !== "";
  const tiles = wanted
    ? tally.filter(([t]) => t.toLowerCase().includes(wanted))
    : all
      ? tally
      : [...tally.slice(0, TOPICS_SHOWN), ...tally.slice(TOPICS_SHOWN).filter(([t]) => chosen.includes(t))];
  if (tally.length === 0) return <div className="mb-4" />;
  return (
    <div role="group" aria-label="Topic" className="mb-5 mt-5">
      <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="label">Topics</span>
        <Input
          type="search"
          aria-label="Search topics"
          placeholder={`Find a topic, ${tally.length} in all`}
          className="h-9 w-full text-[13px] sm:w-60"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!wanted && tally.length > TOPICS_SHOWN && (
          <button
            type="button"
            aria-expanded={all}
            onClick={() => setAll(!all)}
            className="ml-auto cursor-pointer text-[13px] font-medium underline underline-offset-4 hover:text-black"
          >
            {all ? "Show fewer" : `Show all ${tally.length}`}
          </button>
        )}
      </div>
      <div
        className={cn(
          "gap-2 sm:grid sm:grid-cols-4 lg:grid-cols-8",
          wide ? "grid grid-cols-2" : "-mx-6 flex overflow-x-auto px-6 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0",
        )}
      >
        {tiles.map(([t, n]) => {
          const on = chosen.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              title={t}
              onClick={() => onToggle(t)}
              className={cn(
                "flex min-w-0 cursor-pointer flex-col rounded-[12px] border p-2.5 text-left transition-colors",
                !wide && "w-[128px] flex-none sm:w-auto",
                on ? "border-[#1f1f1c] bg-[#1f1f1c] text-white [--bg:#1f1f1c]" : "border-black/[.08] bg-white text-ink [--bg:#fff] hover:border-ink/45",
              )}
            >
              <TopicArt topic={t} className="w-full px-1" />
              <span className="mt-2 truncate text-[13px] font-medium">{t}</span>
              <span className={cn("font-mono text-[11px]", on ? "text-white/55" : "text-ink/45")}>
                {n} {n === 1 ? "problem" : "problems"}
              </span>
            </button>
          );
        })}
      </div>
      {tiles.length === 0 && <p className="py-3 text-sm text-ink/50">No topic matches "{search.trim()}".</p>}
    </div>
  );
}

function List({ found, styles, language, starting, onStart }: { found: Row[]; styles: string[]; language: Language; starting: boolean; onStart: (problem: ProblemSummary) => void }) {
  const [limit, setLimit] = useState(PAGE);
  if (found.length === 0) return <p className="panel px-4 py-8 text-center text-sm text-ink/60">No problems match these filters.</p>;
  return (
    <>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="label hairline border-b text-left [&>th]:px-5 [&>th]:py-2.5 [&>th]:font-normal">
              <th>Problem</th>
              <th className="max-md:hidden">Style of</th>
              <th>Level</th>
              <th>You</th>
              <th className="text-right">In {LANGUAGE_LABELS[language]}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[.06]">
            {found.slice(0, limit).map((row) => (
              <Line key={row.problem.id} row={row} styles={styles} language={language} starting={starting} onStart={onStart} />
            ))}
          </tbody>
        </table>
      </div>
      {found.length > limit && (
        <div className="mt-3 flex items-center justify-center gap-3 text-sm text-ink/60">
          Showing {limit} of {found.length.toLocaleString()}
          <Button size="sm" variant="outline" onClick={() => setLimit(limit + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </>
  );
}

function Line({ row, styles, language, starting, onStart }: { row: Row; styles: string[]; language: Language; starting: boolean; onStart: (problem: ProblemSummary) => void }) {
  const { problem, status, attempts, reached, best } = row;
  const used = languageFor(problem, language);
  const parts = 1 + problem.followUps.length;
  // Any company filtered by comes first, so it isn't hidden behind the "+2".
  const companies = [...problem.companies].sort((a, b) => Number(styles.includes(b)) - Number(styles.includes(a))).slice(0, 2).join(", ");
  const more = problem.companies.length - 2;
  return (
    <tr className="transition-colors hover:bg-black/[.02] [&>td]:px-5 [&>td]:py-3">
      <td>
        <span className="block text-[15px] font-medium">{problem.title}</span>
        <span className="mt-0.5 block text-xs text-ink/50" title={problem.followUps.length > 0 ? `Follow-ups: ${problem.followUps.join(", ")}` : undefined}>
          {[...problem.topics.slice(0, 3), problem.followUps.length > 0 && `${problem.followUps.length} follow-up${problem.followUps.length === 1 ? "" : "s"}`]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </td>
      <td className="max-w-[190px] truncate text-[13px] text-ink/60 max-md:hidden" title={companies ? `In the style of ${problem.companies.join(", ")}` : undefined}>
        {companies || <span className="text-ink/30">—</span>}
        {more > 0 && ` +${more}`}
      </td>
      <td className={cn("label whitespace-nowrap", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</td>
      <td className="whitespace-nowrap">
        {status === "new" ? (
          <span className="text-ink/30">—</span>
        ) : (
          <span className="flex items-center gap-2">
            {best !== null && <b className="mark-lime font-mono text-xs font-medium">{best.toFixed(1)}</b>}
            <span className={cn("text-[13px]", status === "solved" ? "text-pass" : "text-ink/55")}>{status === "solved" ? "Solved" : `Tried, part ${reached} of ${parts}`}</span>
          </span>
        )}
      </td>
      <td className="text-right">
        {used !== language && <span className="mr-2 whitespace-nowrap text-xs text-ink/50 max-sm:hidden">{LANGUAGE_LABELS[used]} only</span>}
        <Button size="sm" variant="outline" disabled={starting} aria-label={`${attempts > 0 ? "Practice again" : "Start"}: ${problem.title}`} onClick={() => onStart(problem)}>
          {attempts > 0 ? "Again" : "Start"}
        </Button>
      </td>
    </tr>
  );
}
