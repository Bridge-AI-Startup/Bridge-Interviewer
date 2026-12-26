import type { EventDto, Language } from "@interviewer/shared";
import { CodeEditor } from "@/components/room/CodeEditor";
import { mmss } from "@/lib/utils";

/** The candidate's code at any moment, from the copies saved during the interview (about every 5 seconds while typing). */
export function Replay({ events, language, at, onMove }: { events: EventDto[]; language: Language; at: number | null; onMove: (t: number) => void }) {
  // Whole seconds, so the slider's last step reaches the end.
  const end = Math.ceil((events[events.length - 1]?.t ?? 0) / 1000) * 1000;
  const t = at ?? end;
  const snapshot = events.filter((e) => e.type === "code-snapshot" && e.t <= t).pop();
  return (
    <div className="space-y-3" data-testid="replay">
      {snapshot ? (
        <div className="h-80">
          <CodeEditor language={language} value={String(snapshot.data.code)} readOnly />
        </div>
      ) : (
        <p className="grid h-80 place-items-center text-sm text-ink/60">You hadn't written any code yet.</p>
      )}
      <label className="flex min-h-11 items-center gap-3">
        <span className="sr-only">Moment in the interview</span>
        <input
          type="range"
          className="min-w-0 flex-1 cursor-pointer accent-accent"
          min={0}
          max={end}
          step={1000}
          value={t}
          aria-valuetext={mmss(t)}
          onChange={(e) => onMove(Number(e.target.value))}
        />
        <span className="font-mono text-[11px] text-ink/60">
          {mmss(t)} / {mmss(end)}
        </span>
      </label>
    </div>
  );
}
