import type { TranscriptLine } from "@interviewer/shared";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function TranscriptView({ lines, pending }: { lines: Pick<TranscriptLine, "speaker" | "text">[]; pending?: string | null }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void end.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length, pending]);
  return (
    <div className="space-y-3.5" aria-live="polite" data-testid="transcript">
      {lines.length === 0 && !pending && <p className="text-sm text-ink/50">The conversation will appear here.</p>}
      {lines.map((line, i) => {
        const interviewer = line.speaker === "interviewer";
        return (
          <div key={i} className="grid grid-cols-[84px_1fr] items-baseline gap-3">
            <span className={cn("text-[9px] font-semibold uppercase tracking-[1.2px]", interviewer ? "text-indigo-400" : "text-ink/45")}>
              {interviewer ? "Interviewer" : "You"}
              <span className="sr-only">: </span>
            </span>
            <span className={cn("text-[15px] leading-[1.45]", interviewer ? "text-slate-800" : "text-ink/70")}>{line.text}</span>
          </div>
        );
      })}
      {pending && <p className="chip chip-pulse text-accent">{pending}</p>}
      <div ref={end} />
    </div>
  );
}
