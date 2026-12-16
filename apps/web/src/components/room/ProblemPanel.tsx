import type { PublicProblem } from "@interviewer/shared";
import { Markdown } from "../Markdown";

export function ProblemPanel({ problem }: { problem: PublicProblem }) {
  return (
    <section aria-label="Problem" className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{problem.difficulty}</p>
        <h2 className="text-lg font-semibold">{problem.title}</h2>
      </div>
      <Markdown source={problem.statement} />
      <div className="space-y-3">
        {problem.examples.map((example, i) => (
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
