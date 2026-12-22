import type { ScoreEntry } from "@interviewer/shared";
import { cn, mmss } from "@/lib/utils";

/** One scored area of a report. Each cited moment is a button that jumps to it. */
export function ScoreCard({ score, name, onSeek }: { score: ScoreEntry; name: string; onSeek: (id: string, t: number) => void }) {
  return (
    <div className="rounded-lg border border-stone-200 p-3" data-testid={`score-${score.rubricId}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-medium">{name}</h3>
        <span className={cn("rounded px-2 py-0.5 text-sm", score.score === null ? "bg-stone-100 text-stone-500" : score.score >= 4 ? "bg-emerald-100 text-emerald-800" : score.score === 3 ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-800")}>
          {score.score === null ? "Not enough evidence" : `${score.score}/5`}
        </span>
      </div>
      <p className="mt-1 text-sm text-stone-700">{score.summary}</p>
      {score.citations.length > 0 && (
        <ul className="mt-2 space-y-1">
          {score.citations.map((c, i) => (
            <li key={i}>
              <button type="button" className="text-left text-xs text-stone-600 hover:text-stone-900" onClick={() => onSeek(c.eventId, c.t)}>
                <span className="font-mono text-stone-900 underline">{mmss(c.t)}</span> “{c.quote}”
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
