import type { TranscriptLine } from "@interviewer/shared";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function TranscriptView({ lines, pending }: { lines: Pick<TranscriptLine, "speaker" | "text">[]; pending?: string | null }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void end.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length, pending]);
  return (
    <div className="space-y-2" aria-live="polite" data-testid="transcript">
      {lines.length === 0 && !pending && <p className="text-sm text-stone-500">The conversation will appear here.</p>}
      {lines.map((line, i) => (
        <div key={i} className={cn("max-w-[90%] rounded-lg px-3 py-2 text-sm", line.speaker === "interviewer" ? "bg-stone-100" : "ml-auto bg-stone-900 text-white")}>
          <span className="sr-only">{line.speaker === "interviewer" ? "Interviewer: " : "You: "}</span>
          {line.text}
        </div>
      ))}
      {pending && <p className="text-xs text-stone-500">{pending}</p>}
      <div ref={end} />
    </div>
  );
}
