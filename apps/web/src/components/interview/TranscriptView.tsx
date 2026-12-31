import type { TranscriptLine } from "@interviewer/shared";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function TranscriptView({ lines, pending }: { lines: Pick<TranscriptLine, "speaker" | "text">[]; pending?: string | null }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // In the room the conversation has its own scrolling box: move that, not the page.
    const box = end.current?.closest<HTMLElement>("[data-transcript-scroll]");
    if (box) box.scrollTop = box.scrollHeight;
    else void end.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length, pending]);
  return (
    <div className="space-y-3.5" aria-live="polite" data-testid="transcript">
      {lines.length === 0 && !pending && <p className="text-sm text-ink/50">The conversation will appear here.</p>}
      {lines.map((line, i) => {
        const interviewer = line.speaker === "interviewer";
        return (
          <div key={i} className="grid items-baseline gap-x-3 gap-y-1 sm:grid-cols-[84px_minmax(0,1fr)]">
            <span className={cn("text-[9px] font-semibold uppercase tracking-[1.2px]", interviewer ? "text-ink" : "text-ink/45")}>
              {interviewer ? "Interviewer" : "You"}
              <span className="sr-only">: </span>
            </span>
            <span className={cn("break-words text-[15px] leading-[1.45]", interviewer ? "text-slate-800" : "text-ink/70")}>{line.text}</span>
          </div>
        );
      })}
      {pending && <p className="chip chip-pulse chip-lime">{pending}</p>}
      <div ref={end} />
    </div>
  );
}
