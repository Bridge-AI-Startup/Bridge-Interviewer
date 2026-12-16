import type { ModeDefinition } from "@interviewer/shared";
import { cn } from "@/lib/utils";

export function PhaseSteps({ mode, current }: { mode: ModeDefinition; current: string | null }) {
  const index = mode.phases.findIndex((p) => p.id === current);
  return (
    <ol aria-label="Interview phases" className="hidden items-center gap-1 text-xs lg:flex">
      {mode.phases.map((phase, i) => (
        <li
          key={phase.id}
          aria-current={i === index ? "step" : undefined}
          className={cn(
            "rounded-full px-2.5 py-1",
            i === index ? "bg-stone-900 text-white" : i < index ? "bg-stone-200 text-stone-600" : "text-stone-400",
          )}
        >
          {phase.name}
        </li>
      ))}
    </ol>
  );
}
