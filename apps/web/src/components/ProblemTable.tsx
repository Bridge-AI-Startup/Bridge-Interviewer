import { LANGUAGE_LABELS, type Language, type ProblemSummary } from "@interviewer/shared";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { BUNDLES, idsIn } from "@/lib/bundles";
import { choices, filterRows, KIND_LABELS, put, readSort, SORTS, STATUS_LABELS, toggle, type Multi, type Row } from "@/lib/problemFilters";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { FilterMenu, Menu } from "./FilterMenu";
import { TopicArt } from "./ProblemArt";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";

const PAGE = 50;
/** What "Clear" leaves alone: the list being looked at, how much of it, and the order. */
const KEPT = ["bundle", "first", "sort"];

/** The filters on the page, in order. Topics open as pictures; the others as a list of checkboxes. Language and "followups" still work from the address. */
const MENUS = ["difficulty", "topic", "style", "status", "type"] as const satisfies readonly Multi[];
const NAMES: Record<Multi, string> = { difficulty: "Difficulty", status: "Status", topic: "Topic", style: "Company", type: "Type", language: "Language" };
/** Filters whose choices have a set order and wording. The others list their choices by how many problems each covers. */
const FIXED: Partial<Record<Multi, Record<string, string>>> = { difficulty: DIFFICULTY_LABELS, status: STATUS_LABELS, type: KIND_LABELS, language: LANGUAGE_LABELS };
const labelOf = (filter: Multi, value: string) => FIXED[filter]?.[value] ?? value;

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
  // The counts beside each choice are for the list being looked at, not the whole catalogue.
  const cut = params.get("first");
  const scope = useMemo(() => {
    const ids = bundle && idsIn(bundle, cut);
    return ids ? rows.filter((r) => ids.includes(r.problem.id)) : rows;
  }, [rows, bundle, cut]);
  const menus = useMemo(
    () =>
      MENUS.map((filter) => {
        const counts = choices(scope, filter);
        const values = FIXED[filter] ? Object.keys(FIXED[filter]) : [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
        return { filter, options: values.map((value) => ({ value, label: labelOf(filter, value), count: counts.get(value) ?? 0 })).filter((o) => o.count > 0 || filter === "status") };
      }),
    [scope],
  );
  const filtered = [...params.keys()].some((key) => !KEPT.includes(key));
  // Clearing keeps the list being looked at: that is chosen beside the table, not here.
  const cleared = new URLSearchParams([...params].filter(([key]) => KEPT.includes(key)));

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" aria-hidden />
        <Input
          type="search"
          aria-label="Search problems"
          placeholder={bundle ? `Search ${bundle.name}` : `Search ${scope.length.toLocaleString()} problems`}
          className="h-11 rounded-[12px] pl-10 text-[15px]"
          value={params.get("q") ?? ""}
          onChange={(e) => onChange(put(params, "q", e.target.value), true)}
        />
      </div>

      {/* On a phone the menus are one row that scrolls sideways. Their sheets are fixed to the screen, so the row doesn't cut them off. */}
      <div className="mt-3 flex items-center gap-1.5 max-sm:-mx-6 max-sm:overflow-x-auto max-sm:px-6 max-sm:py-0.5">
        {menus.map(({ filter, options }) =>
          options.length === 0 ? null : filter === "topic" ? (
            <Menu key={filter} name={NAMES.topic} chosen={params.getAll("topic")} wide>
              <TopicTiles tally={options} chosen={params.getAll("topic")} onToggle={(topic) => onChange(toggle(params, "topic", topic))} />
            </Menu>
          ) : (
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
        {filtered && (
          <button type="button" className="flex-none cursor-pointer whitespace-nowrap px-1.5 text-[13px] text-ink/55 hover:text-ink" onClick={() => onChange(cleared)}>
            Clear
          </button>
        )}
        <span role="status" className="ml-auto flex-none whitespace-nowrap pl-3 text-[13px] text-ink/50 max-sm:hidden">
          {found.length.toLocaleString()} {found.length === 1 ? "problem" : "problems"}
        </span>
        <Select
          aria-label="Sort by"
          className="h-8 w-auto flex-none border-transparent bg-transparent px-1 text-[13px] text-ink/70 hover:border-black/15 max-sm:hidden"
          value={readSort(params)}
          onChange={(e) => onChange(put(params, "sort", e.target.value === "default" ? "" : e.target.value))}
        >
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {value === "default" ? (bundle ? "List order" : "Default order") : `By ${label.toLowerCase()}`}
            </option>
          ))}
        </Select>
      </div>

      {/* A new search starts again from the first page. */}
      <List key={params.toString()} found={found} styles={params.getAll("style")} language={language} starting={starting} onStart={onStart} />
    </div>
  );
}

/** The topic filter: picture tiles, most common first, with a search. Several can be chosen. */
function TopicTiles({ tally, chosen, onToggle }: { tally: { value: string; count: number }[]; chosen: string[]; onToggle: (topic: string) => void }) {
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const tiles = wanted ? tally.filter((o) => o.value.toLowerCase().includes(wanted)) : tally;
  return (
    <>
      <Input
        type="search"
        aria-label="Search topics"
        placeholder={`Find a topic, ${tally.length} in all`}
        className="mb-2 h-9"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="grid max-h-[min(23rem,50vh)] grid-cols-2 gap-2 overflow-y-auto p-px sm:grid-cols-4">
        {tiles.map(({ value: t, count: n }) => {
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
      {tiles.length === 0 && <p className="px-2 py-3 text-sm text-ink/50">No topic matches "{search.trim()}".</p>}
    </>
  );
}

function List({ found, styles, language, starting, onStart }: { found: Row[]; styles: string[]; language: Language; starting: boolean; onStart: (problem: ProblemSummary) => void }) {
  const [limit, setLimit] = useState(PAGE);
  if (found.length === 0) return <p className="mt-10 text-center text-sm text-ink/55">No problems match. Try fewer filters.</p>;
  return (
    <>
      <table className="mt-4 w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Problem</th>
            <th>Company</th>
            <th>Level</th>
            <th>You</th>
            <th>Start</th>
          </tr>
        </thead>
        <tbody className="hairline divide-y divide-black/[.06] border-y">
          {found.slice(0, limit).map((row) => (
            <Line key={row.problem.id} row={row} styles={styles} language={language} starting={starting} onStart={onStart} />
          ))}
        </tbody>
      </table>
      {found.length > limit && (
        <div className="mt-5 flex items-center justify-center gap-3 text-[13px] text-ink/55">
          {limit} of {found.length.toLocaleString()}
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
  const result = status === "solved" ? "Solved" : `Part ${reached} of ${parts}`;
  const about = [...problem.topics.slice(0, 3), used !== language && `${LANGUAGE_LABELS[used]} only`].filter(Boolean).join(" · ");
  return (
    <tr className="group transition-colors hover:bg-black/[.025] [&>td]:py-3 [&>td]:pr-4 [&>td:first-child]:pl-2 [&>td:last-child]:pr-2">
      <td>
        <span className="block text-[15px] font-medium">{problem.title}</span>
        <span className="mt-0.5 block text-xs text-ink/45">
          {/* On a phone the level and result columns fold into this line. */}
          <span className={cn("sm:hidden", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</span>
          {about && <span className="sm:hidden"> · </span>}
          {about}
          {status !== "new" && <span className={cn("sm:hidden", status === "solved" && "text-pass")}> · {result}</span>}
        </span>
      </td>
      <td className="max-w-[180px] truncate text-[13px] text-ink/50 max-xl:hidden" title={companies ? `In the style of ${problem.companies.join(", ")}` : undefined}>
        {companies}
        {more > 0 && ` +${more}`}
      </td>
      <td className={cn("w-20 whitespace-nowrap text-[13px] max-sm:hidden", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</td>
      <td className="w-36 whitespace-nowrap text-[13px] max-sm:hidden">
        {status !== "new" && (
          <span className="flex items-center gap-2">
            <span className={status === "solved" ? "text-pass" : "text-ink/55"}>{result}</span>
            {best !== null && <b className="mark-lime font-mono text-[11px] font-medium">{best.toFixed(1)}</b>}
          </span>
        )}
      </td>
      <td className="w-px whitespace-nowrap text-right">
        {/* Quiet until the row is pointed at, so a thousand buttons don't line the page. Always drawn where there is no pointer. */}
        <Button
          size="sm"
          variant="outline"
          disabled={starting}
          aria-label={`${attempts > 0 ? "Practice again" : "Start"}: ${problem.title}`}
          onClick={() => onStart(problem)}
          className="[@media(hover:hover)]:border-transparent [@media(hover:hover)]:text-ink/45 [@media(hover:hover)]:focus-visible:border-ink [@media(hover:hover)]:focus-visible:text-ink [@media(hover:hover)]:group-hover:border-ink [@media(hover:hover)]:group-hover:bg-ink [@media(hover:hover)]:group-hover:text-white"
        >
          {attempts > 0 ? "Again" : "Start"}
        </Button>
      </td>
    </tr>
  );
}
