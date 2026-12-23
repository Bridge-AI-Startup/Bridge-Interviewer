import type { ModeDefinition } from "@interviewer/shared";
import { cn } from "@/lib/utils";

export function PhaseSteps({ mode, current }: { mode: ModeDefinition; current: string | null }) {
  const index = mode.phases.findIndex((p) => p.id === current);
  return (
    <ol aria-label="Interview phases" className="hidden items-center gap-4 lg:flex">
      {mode.phases.map((phase, i) => (
        <li
          key={phase.id}
          aria-current={i === index ? "step" : undefined}
          className={cn("chip", i === index ? "text-accent" : i < index ? "text-ink/45" : "chip-hollow text-ink/35")}
        >
          {phase.name}
        </li>
      ))}
    </ol>
  );
}
