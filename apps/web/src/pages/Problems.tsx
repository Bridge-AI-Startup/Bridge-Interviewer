import { getMode, totalMinutes } from "@interviewer/shared";
import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { ProblemTable } from "@/components/ProblemTable";
import { ErrorText, Select } from "@/components/ui/field";
import { usePractice } from "@/hooks/usePractice";
import { useAuth } from "@/lib/auth";
import { BUNDLES, idsIn, problemsIn } from "@/lib/bundles";
import { put, toRows } from "@/lib/problemFilters";
import { recommended } from "@/lib/upNext";
import { cn } from "@/lib/utils";

const GROUPS = [
  ["core", null],
  ["role", "By role"],
] as const;
const MINUTES = totalMinutes(getMode("coding"));

/** Every problem, to browse: the lists down the side, and beside them the search, the filters and the problems. What to do next is on Home. */
export function ProblemsPage() {
  const { sessions, problems, sessionsError, problemsError, language, starting, startError, start } = usePractice();
  const [params, setParams] = useSearchParams();
  const timeline = useAuth().profile?.timeline;
  // The list's own order is the recommended one, so it opens on the same problems Home suggests.
  const rows = useMemo(
    () => toRows(recommended({ problems: problems ?? [], sessions: sessions ?? [], language, timeline }), sessions ?? []),
    [problems, sessions, language, timeline],
  );
  // Each list with its problems that exist and how many of them are solved. A list with none is left out.
  const lists = useMemo(() => {
    const solved = new Set(rows.filter((r) => r.status === "solved").map((r) => r.problem.id));
    const all = rows.map((r) => r.problem);
    return BUNDLES.map((bundle) => {
      const inside = problemsIn(bundle, all);
      // How far through each length on offer, and the whole list last.
      const lengths = [...(bundle.cuts ?? []).map(String), ""].map((cut) => {
        const ids = idsIn(bundle, cut);
        const part = inside.filter((p) => ids.includes(p.id));
        return { cut, size: part.length, solved: part.filter((p) => solved.has(p.id)).length };
      });
      return { bundle, size: inside.length, lengths };
    }).filter((l) => l.size > 0);
  }, [rows]);
  const everything = { size: rows.length };
  const open = lists.find((l) => l.bundle.id === params.get("bundle"));
  const length = open && (open.lengths.find((l) => l.cut === params.get("first")) ?? open.lengths.at(-1)!);
  // Another list starts clean: filters left over from the last one would hide most of a short list.
  const choose = (id: string) => setParams(id ? { bundle: id } : {});

  return (
    <AppShell>
      <PageHeader title="Problems" />
      {sessionsError && <ErrorText className="mb-4">{sessionsError} Solved marks are missing until it loads.</ErrorText>}
      {problemsError ? (
        <ErrorText>{problemsError}</ErrorText>
      ) : !problems || (!sessions && !sessionsError) ? (
        <Spinner />
      ) : (
        <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
          {/* On a wide screen the lists stay beside the table. Below that they are one menu above it. */}
          <nav aria-label="Lists" className="max-lg:hidden lg:sticky lg:top-[76px] lg:self-start">
            <ListLink name="All problems" size={everything.size} open={!open} onClick={() => choose("")} />
            {GROUPS.map(([group, name]) => (
              <div key={group}>
                {name && <h2 className="label mb-1 mt-6 px-2.5">{name}</h2>}
                {lists
                  .filter((l) => l.bundle.group === group)
                  .map((l) => (
                    <ListLink key={l.bundle.id} name={l.bundle.name} size={l.size} open={open === l} onClick={() => choose(l.bundle.id)} />
                  ))}
              </div>
            ))}
          </nav>
          <Select aria-label="List" className="mb-3 h-10 lg:hidden" value={open?.bundle.id ?? ""} onChange={(e) => choose(e.target.value)}>
            <option value="">All problems ({everything.size.toLocaleString()})</option>
            {lists.map((l) => (
              <option key={l.bundle.id} value={l.bundle.id}>
                {l.bundle.name}
              </option>
            ))}
          </Select>

          <div className="min-w-0">
            {open && length && (
              <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className="mr-auto min-w-0">
                  <h2 className="text-[17px]">{open.bundle.name}</h2>
                  <p className="mt-0.5 text-sm text-ink/60">{open.bundle.about}</p>
                  {open.lengths.length > 1 && (
                    <div role="group" aria-label="How much of the list" className="mt-3 inline-flex gap-0.5 rounded-full border border-black/12 bg-white p-[3px]">
                      {open.lengths.map((l) => (
                        <button
                          key={l.cut}
                          type="button"
                          aria-pressed={l === length}
                          onClick={() => setParams(put(params, "first", l.cut))}
                          className={cn(
                            "h-7 cursor-pointer rounded-full px-3 text-[13px] transition-colors",
                            l === length ? "bg-ink font-medium text-white" : "text-ink/65 hover:text-ink",
                          )}
                        >
                          {l.cut ? `First ${l.size}` : `All ${l.size}`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="w-full sm:w-56">
                  <p className="flex justify-between text-xs text-ink/60">
                    <span>
                      {length.solved} of {length.size} solved
                    </span>
                    <span>about {Math.round((length.size * MINUTES) / 60)} h in all</span>
                  </p>
                  <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-black/[.07]" aria-hidden>
                    <span className="block h-full rounded-full bg-pass" style={{ width: `${(length.solved / length.size) * 100}%` }} />
                  </span>
                </div>
              </div>
            )}
            <ProblemTable
              rows={rows}
              params={params}
              onChange={(next, replace = false) => setParams(next, { replace })}
              language={language}
              starting={starting}
              onStart={(problem) => void start(problem)}
            />
          </div>
        </div>
      )}
      {/* Fixed, because the button pressed may be far down the list. */}
      {startError && (
        <div className="panel fixed inset-x-4 bottom-4 z-30 mx-auto max-w-lg px-5 py-3 shadow-lg">
          <ErrorText>{startError}</ErrorText>
        </div>
      )}
    </AppShell>
  );
}

function ListLink({ name, size, open, onClick }: { name: string; size: number; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-current={open ? "true" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-baseline justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
        open ? "bg-black/[.06] font-medium text-ink" : "text-ink/65 hover:text-ink",
      )}
    >
      <span className="min-w-0">{name}</span>
      <span className="flex-none text-xs font-normal text-ink/40">{size.toLocaleString()}</span>
    </button>
  );
}
