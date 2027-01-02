import { getMode, totalMinutes } from "@interviewer/shared";
import { useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { LanguageSelect } from "@/components/LanguageSelect";
import { ProblemTable } from "@/components/ProblemTable";
import { ErrorText } from "@/components/ui/field";
import { usePractice } from "@/hooks/usePractice";
import { BUNDLES, problemsIn, type Bundle } from "@/lib/bundles";
import { toRows, type Row } from "@/lib/problemFilters";
import { cn } from "@/lib/utils";

const GROUPS = [
  ["time", "Short on time"],
  ["role", "By role"],
] as const;
const MINUTES = totalMinutes(getMode("coding"));

/** Every problem, to browse: bundles, filters and the list. What to do next is on Home. */
export function ProblemsPage() {
  const { sessions, problems, sessionsError, problemsError, language, setLanguage, starting, startError, start } = usePractice();
  const [params, setParams] = useSearchParams();
  const list = useRef<HTMLElement>(null);
  const showList = () => list.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const rows = useMemo(() => toRows(problems ?? [], sessions ?? []), [problems, sessions]);

  return (
    <AppShell>
      <PageHeader title="Problems" sub={`Every problem, to search and start. Each one is a ${MINUTES}-minute interview.`}>
        <span className="text-sm text-ink/60">Interview in</span>
        <LanguageSelect value={language} onChange={setLanguage} className="h-9 w-36" />
      </PageHeader>
      {sessionsError && <ErrorText className="mb-4">{sessionsError} Solved marks are missing until it loads.</ErrorText>}
      {problemsError ? (
        <ErrorText>{problemsError}</ErrorText>
      ) : !problems || (!sessions && !sessionsError) ? (
        <Spinner />
      ) : (
        <>
          <section aria-labelledby="bundles">
            <h2 id="bundles" className="mb-3 font-sans text-[15px] font-semibold tracking-normal">
              Bundles
            </h2>
            {GROUPS.map(([group, name]) => (
              <div key={group} className="mb-5">
                <h3 className="label mb-2">{name}</h3>
                {/* On a phone they scroll sideways, so the list below stays within reach. */}
                <div className="grid gap-3 max-sm:-mx-6 max-sm:snap-x max-sm:scroll-px-6 max-sm:auto-cols-[75%] max-sm:grid-flow-col max-sm:overflow-x-auto max-sm:px-6 max-sm:pb-2 sm:grid-cols-2 lg:grid-cols-4">
                  {BUNDLES.filter((b) => b.group === group).map((bundle) => (
                    <BundleCard
                      key={bundle.id}
                      bundle={bundle}
                      rows={rows}
                      open={params.get("bundle") === bundle.id}
                      onToggle={(open) => {
                        setParams(open ? { bundle: bundle.id } : {});
                        if (open) showList();
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>

          <section ref={list} aria-labelledby="all-problems" className="mt-10 min-h-screen scroll-mt-28 sm:scroll-mt-20">
            <h2 id="all-problems" className="mb-3 font-sans text-[15px] font-semibold tracking-normal">
              All problems
            </h2>
            <ProblemTable
              rows={rows}
              params={params}
              onChange={(next, replace = false) => setParams(next, { replace })}
              language={language}
              starting={starting}
              onStart={(problem) => void start(problem)}
            />
          </section>
        </>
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

function BundleCard({ bundle, rows, open, onToggle }: { bundle: Bundle; rows: Row[]; open: boolean; onToggle: (open: boolean) => void }) {
  const solvedIds = new Set(rows.filter((r) => r.status === "solved").map((r) => r.problem.id));
  const problems = problemsIn(bundle, rows.map((r) => r.problem));
  if (problems.length === 0) return null;
  const solved = problems.filter((p) => solvedIds.has(p.id)).length;
  return (
    <button
      type="button"
      aria-pressed={open}
      onClick={() => onToggle(!open)}
      className={cn(
        "panel flex cursor-pointer snap-start flex-col p-4 text-left transition-colors hover:border-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
        open && "border-ink",
      )}
    >
      <span className="text-sm font-semibold">{bundle.name}</span>
      <span className="mb-3 mt-1 text-[13px] text-ink/60">{bundle.about}</span>
      <span className="mt-auto flex w-full justify-between gap-2 text-xs text-ink/60">
        <span>
          {problems.length} problems · {Math.round((problems.length * MINUTES) / 60)} h
        </span>
        <span>
          {solved} of {problems.length} solved
        </span>
      </span>
      <span className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-black/[.07]" aria-hidden>
        <span className="block h-full rounded-full bg-pass" style={{ width: `${(solved / problems.length) * 100}%` }} />
      </span>
    </button>
  );
}
