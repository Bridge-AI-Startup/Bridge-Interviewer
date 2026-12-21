import type { CaseResult, TestRunResult } from "@interviewer/shared";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<CaseResult["status"], string> = {
  passed: "Passed",
  failed: "Wrong answer",
  error: "Error",
  timeout: "Too slow",
};

const STATUS_STYLE: Record<CaseResult["status"], string> = {
  passed: "bg-emerald-100 text-emerald-800",
  failed: "bg-amber-100 text-amber-900",
  error: "bg-red-100 text-red-800",
  timeout: "bg-violet-100 text-violet-800",
};

export function TestResults({ run }: { run: TestRunResult }) {
  const kind = run.kind === "examples" ? "Examples" : run.kind === "hidden" ? "Hidden tests" : "Final tests";
  const label = run.part ? `Part ${run.part + 1} ${kind.toLowerCase()}` : kind;
  return (
    <div className="space-y-3 text-sm" data-testid="test-results">
      <p className="font-medium">
        {label}: {run.loadError ? "your code didn't load" : `${run.passed} of ${run.total} passed`}
        {run.timedOut && " (the run hit its time limit)"}
      </p>
      {run.loadError && (
        <pre className="whitespace-pre-wrap rounded-md bg-red-50 p-3 font-mono text-xs text-red-800">{run.loadError}</pre>
      )}
      {run.kind === "hidden" ? (
        <div className="flex flex-wrap gap-1.5">
          {run.cases.map((c) => (
            <span key={c.index} title={c.error ?? STATUS_LABEL[c.status]} className={cn("rounded px-2 py-0.5 text-xs", STATUS_STYLE[c.status])}>
              {c.index + 1}: {STATUS_LABEL[c.status]}
            </span>
          ))}
        </div>
      ) : (
        <ul className="space-y-2">
          {run.cases.map((c) => (
            <li key={c.index} className="rounded-md border border-stone-200 p-2 font-mono text-xs leading-5">
              <span className={cn("mb-1 inline-block rounded px-2 py-0.5 font-sans", STATUS_STYLE[c.status])}>
                {STATUS_LABEL[c.status]}
              </span>
              {c.input && <div><span className="text-stone-500">Input: </span>{c.input}</div>}
              {c.expected && <div><span className="text-stone-500">Expected: </span>{c.expected}</div>}
              {c.actual && <div><span className="text-stone-500">Got: </span>{c.actual}</div>}
              {c.error && <div className="text-red-700">{c.error}</div>}
              {c.output && <pre className="mt-1 whitespace-pre-wrap text-stone-600">{c.output}</pre>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
