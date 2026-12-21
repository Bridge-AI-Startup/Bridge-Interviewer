import type { PublicProblem } from "@interviewer/shared";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Markdown } from "../Markdown";

/**
 * The problem as the candidate reads it. A problem can have several parts;
 * only the parts reached so far are here. A new part opens by itself when the
 * interviewer moves on, and earlier parts stay readable in their tabs.
 */
export function ProblemPanel({ problem, passed = [] }: { problem: PublicProblem; passed?: boolean[] }) {
  const current = problem.parts.length - 1;
  // A tab the candidate picked holds only until a new part arrives.
  const [picked, setPicked] = useState<{ index: number; of: number } | null>(null);
  const setShown = (index: number) => setPicked({ index, of: current });
  const part = problem.parts[picked && picked.of === current ? picked.index : current]!;

  return (
    <section aria-label="Problem" className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{problem.difficulty}</p>
        <h2 className="text-lg font-semibold">{problem.title}</h2>
      </div>
      {problem.parts.length > 1 && (
        <div role="tablist" aria-label="Parts of the problem" className="flex flex-wrap gap-1.5">
          {problem.parts.map((p) => (
            <button
              key={p.index}
              type="button"
              role="tab"
              aria-selected={p.index === part.index}
              onClick={() => setShown(p.index)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium",
                p.index === part.index ? "border-stone-900 bg-stone-900 text-white" : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
              )}
            >
              {passed[p.index] && <span aria-label="passed">✓ </span>}
              Part {p.index + 1}
            </button>
          ))}
        </div>
      )}
      {part.index > 0 && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">
            Part {part.index + 1}: {part.title}
          </h3>
          {part.whatsNew && (
            <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900" data-testid="whats-new">
              <span className="font-medium">What&apos;s new: </span>
              {part.whatsNew}
            </p>
          )}
        </div>
      )}
      <Markdown source={part.statement} />
      {part.index > 0 && (
        <p className="text-sm text-stone-600">
          Write it as a new function, <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-xs">{part.functionName}</code>, below your earlier code.
        </p>
      )}
      <div className="space-y-3">
        {part.examples.map((example, i) => (
          <div key={i} className="rounded-lg border border-stone-200 bg-stone-50 p-3 font-mono text-xs leading-5">
            <div>
              <span className="text-stone-500">Input: </span>
              {example.input}
            </div>
            <div>
              <span className="text-stone-500">Output: </span>
              {example.output}
            </div>
            {example.explanation && <div className="mt-1 font-sans text-stone-600">{example.explanation}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}
