import { LANGUAGE_LABELS, type Language, type ProblemSummary } from "@interviewer/shared";
import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { BUNDLES } from "@/lib/bundles";
import { choices, filterRows, KIND_LABELS, MULTI, put, readSort, SORTS, STATUS_LABELS, toggle, type Multi, type Row } from "@/lib/problemFilters";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor, scoreTone } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { FilterMenu } from "./FilterMenu";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";

const PAGE = 50;
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

const NAMES: Record<Multi, string> = { difficulty: "Difficulty", status: "Status", topic: "Topics", style: "Style of", type: "Type", language: "Language" };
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
  const options = useMemo(
    () =>
      MULTI.map((filter) => {
        const counts = choices(rows, filter);
        const values = FIXED[filter] ? Object.keys(FIXED[filter]) : [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
        return { filter, options: values.map((value) => ({ value, label: labelOf(filter, value), count: counts.get(value) ?? 0 })).filter((o) => o.count > 0 || filter === "status") };
      }),
    [rows],
  );

  const chips = [
    ...(bundle ? [{ label: bundle.name, next: put(params, "bundle", "") }] : []),
    ...MULTI.flatMap((filter) =>
      params.getAll(filter).map((value) => ({ label: filter === "style" ? `Style of ${value}` : labelOf(filter, value), next: toggle(params, filter, value) })),
    ),
    ...(params.has("followups") ? [{ label: "Has follow-ups", next: put(params, "followups", "") }] : []),
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search by title"
          className="h-9 w-full sm:w-56"
          value={params.get("q") ?? ""}
          onChange={(e) => onChange(put(params, "q", e.target.value), true)}
        />
        {options.map(({ filter, options: list }) =>
          list.length === 0 ? null : (
            <FilterMenu
              key={filter}
              name={NAMES[filter]}
              options={list}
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

      <div className="mb-3 mt-3 flex flex-wrap items-center gap-2">
        <span role="status" className="text-sm text-ink/60">
          {found.length.toLocaleString()} {found.length === 1 ? "problem" : "problems"}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            aria-label={`Remove filter: ${chip.label}`}
            onClick={() => onChange(chip.next)}
            className="flex cursor-pointer items-center gap-1 rounded-full bg-black/[.06] py-1 pl-3 pr-2 text-[13px] transition-colors hover:bg-black/10"
          >
            {chip.label}
            <X className="size-3.5 text-ink/50" aria-hidden />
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

const COLUMNS = "grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:grid-cols-[20px_minmax(0,1fr)_190px_84px_44px_150px]";

function List({ found, styles, language, starting, onStart }: { found: Row[]; styles: string[]; language: Language; starting: boolean; onStart: (problem: ProblemSummary) => void }) {
  const [limit, setLimit] = useState(PAGE);
  if (found.length === 0) return <p className="panel px-4 py-8 text-center text-sm text-ink/60">No problems match these filters.</p>;
  return (
    <>
      <div className="panel overflow-hidden">
        <div className={cn(COLUMNS, "label hairline hidden border-b py-2.5 md:grid")} aria-hidden>
          <span />
          <span>Problem</span>
          <span>Style of</span>
          <span>Difficulty</span>
          <span>Best</span>
          <span />
        </div>
        <ul className="divide-y divide-black/[.06]">
          {found.slice(0, limit).map((row) => (
            <Line key={row.problem.id} row={row} styles={styles} language={language} starting={starting} onStart={onStart} />
          ))}
        </ul>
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
  const { problem, status, attempts, reached, best, last } = row;
  const used = languageFor(problem, language);
  const history =
    status === "new" ? STATUS_LABELS.new : `${STATUS_LABELS[status]}: reached part ${reached} of ${1 + problem.followUps.length}, last tried ${dateFormat.format(new Date(last!))}`;
  // Any company filtered by comes first, so it isn't hidden behind the "+2".
  const companies = [...problem.companies].sort((a, b) => Number(styles.includes(b)) - Number(styles.includes(a))).slice(0, 2).join(", ");
  const more = problem.companies.length - 2;
  const style = companies && (
    <span title={`In the style of ${problem.companies.join(", ")}`}>
      {companies}
      {more > 0 && ` +${more}`}
    </span>
  );
  const score = best !== null && <b className={cn("font-mono text-[13px]", scoreTone(best))}>{best.toFixed(1)}</b>;
  return (
    <li className={cn(COLUMNS, "py-2.5 text-sm transition-colors hover:bg-black/[.02]")}>
      <span role="img" aria-label={history} title={history}>
        {status === "solved" ? (
          <Check className="size-4 text-pass" strokeWidth={2.5} aria-hidden />
        ) : (
          <span className={cn("ml-[3px] block size-2.5 rounded-full border", status === "tried" ? "border-amber-700 bg-amber-700/25" : "border-black/20")} />
        )}
      </span>
      <span className="min-w-0">
        <span className="font-medium">{problem.title}</span>
        {problem.followUps.length > 0 && (
          <span className="ml-2 whitespace-nowrap text-xs text-ink/50" title={`Follow-ups: ${problem.followUps.join(", ")}`}>
            +{problem.followUps.length} follow-up{problem.followUps.length === 1 ? "" : "s"}
          </span>
        )}
        <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink/60 md:hidden">
          <span className={DIFFICULTY_TONE[problem.difficulty]}>{DIFFICULTY_LABELS[problem.difficulty]}</span>
          {score}
          {style}
        </span>
      </span>
      <span className="hidden truncate text-[13px] text-ink/60 md:block">{style}</span>
      <span className={cn("hidden text-[13px] md:block", DIFFICULTY_TONE[problem.difficulty])}>{DIFFICULTY_LABELS[problem.difficulty]}</span>
      <span className="hidden md:block">{score || <span className="text-ink/30">—</span>}</span>
      <span className="flex items-center justify-end gap-2">
        {used !== language && <span className="whitespace-nowrap text-xs text-ink/50 max-sm:hidden">{LANGUAGE_LABELS[used]} only</span>}
        <Button size="sm" variant="outline" disabled={starting} aria-label={`${attempts > 0 ? "Practice again" : "Start"}: ${problem.title}`} onClick={() => onStart(problem)}>
          {attempts > 0 ? "Again" : "Start"}
        </Button>
      </span>
    </li>
  );
}
