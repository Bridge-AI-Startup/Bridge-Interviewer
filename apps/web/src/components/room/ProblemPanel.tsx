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
        <p className="label">{problem.difficulty}</p>
        <h2 className="mt-1 text-[26px] leading-[1.1] tracking-[-.015em]">{problem.title}</h2>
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
                "cursor-pointer rounded-full border px-3 py-1 font-label text-[11px] uppercase tracking-[.42px] transition-colors",
                p.index === part.index ? "border-ink bg-ink text-white" : "border-black/15 text-ink/60 hover:border-ink hover:text-ink",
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
          <h3 className="font-sans text-sm font-semibold tracking-normal">
            Part {part.index + 1}: {part.title}
          </h3>
          {part.whatsNew && (
            <p className="rounded-[10px] bg-accent/[.07] px-3 py-2 text-sm text-indigo-950 shadow-[inset_2px_0_0_var(--color-accent)]" data-testid="whats-new">
              <span className="font-medium">What&apos;s new: </span>
              {part.whatsNew}
            </p>
          )}
        </div>
      )}
      <Markdown source={part.statement} />
      {part.index > 0 && (
        <p className="text-sm text-ink/60">
          Write <code className="rounded-[5px] bg-black/5 px-1 py-0.5 font-mono text-xs text-slate-600">{part.functionName}</code> below your earlier code.
        </p>
      )}
      <div className="space-y-3">
        {part.examples.map((example, i) => (
          <div key={i} className="rounded-[10px] border border-black/[.07] bg-black/[.02] p-3 font-mono text-xs leading-5 text-slate-700">
            <div>
              <span className="text-ink/40">Input: </span>
              <span className="whitespace-pre-wrap">{example.input}</span>
            </div>
            <div>
              <span className="text-ink/40">Output: </span>
              {example.output}
            </div>
            {example.explanation && <div className="mt-1.5 font-sans text-[13px] text-ink/60">{example.explanation}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}
