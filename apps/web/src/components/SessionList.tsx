import { LANGUAGE_LABELS, type SessionDto } from "@interviewer/shared";
import { Link } from "react-router";
import { describeSession, DIFFICULTY_LABELS, lengthMinutes, overallScore, scoreTone, weakestArea } from "@/lib/sessions";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** What to show in place of a score when there isn't one. */
function statusLabel(session: SessionDto): { text: string; tone: string } {
  if (session.status === "in-progress") return { text: "In progress", tone: "chip-pulse text-amber-700" };
  if (session.status === "created") return { text: "Not started", tone: "chip-hollow text-ink/45" };
  if (session.status === "abandoned") return { text: "Cancelled", tone: "chip-hollow text-ink/45" };
  if (session.report.status === "ready") return { text: "No score", tone: "chip-hollow text-ink/45" };
  if (session.report.status === "failed") return { text: "Feedback failed", tone: "text-red-600" };
  return { text: "Writing feedback", tone: "chip-pulse chip-lime" };
}

const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4";
const WITH_WEAKEST = "md:grid-cols-[minmax(0,1fr)_150px_170px_64px_128px]";
const WITHOUT_WEAKEST = "md:grid-cols-[minmax(0,1fr)_150px_64px_128px]";

/** Interviews as rows: the problem, how it went, the weakest area, how long it ran and when. Home leaves the weakest area to History. */
export function SessionList({
  sessions,
  onDelete,
  empty = "No interviews yet.",
  weakest: showWeakest = true,
}: {
  sessions: SessionDto[];
  onDelete?: (session: SessionDto) => void;
  empty?: string;
  weakest?: boolean;
}) {
  const COLUMNS = cn(ROW, showWeakest ? WITH_WEAKEST : WITHOUT_WEAKEST);
  if (sessions.length === 0) {
    return <p className="panel px-5 py-6 text-sm text-ink/55">{empty}</p>;
  }
  return (
    <div className="panel overflow-hidden">
      <div className="hairline hidden border-b md:block" aria-hidden>
        <div className={cn(COLUMNS, "label px-4 py-2.5", onDelete && "mr-[76px]")}>
          <span>Problem</span>
          <span>Score</span>
          {showWeakest && <span>Weakest area</span>}
          <span>Length</span>
          <span>When</span>
        </div>
      </div>
      <ul className="divide-y divide-black/[.06]">
        {sessions.map((session) => {
          const score = overallScore(session);
          const weakest = weakestArea(session);
          const minutes = lengthMinutes(session);
          const status = statusLabel(session);
          const quiet = session.status === "created" || session.status === "abandoned";
          return (
            <li key={session.id} className="flex items-center transition-colors hover:bg-black/[.02]">
              <Link to={`/interviews/${session.id}`} className={cn(COLUMNS, "flex-1 px-4 py-3 text-sm")}>
                <span className="min-w-0">
                  <span className={cn("block truncate font-medium", quiet && "font-normal text-ink/55")}>
                    {session.problemTitle ?? "No problem yet"}
                  </span>
                  <span className="block text-xs text-ink/50">
                    <span className="sr-only">{describeSession(session)}. </span>
                    <span aria-hidden>
                      {DIFFICULTY_LABELS[session.difficulty]}
                      {session.language && ` · ${LANGUAGE_LABELS[session.language]}`}
                    </span>
                  </span>
                </span>
                <span>
                  {score !== null ? (
                    <span className="font-mono text-xs text-ink/50">
                      <b className={cn("text-[15px]", scoreTone(score))}>{score.toFixed(1)}</b>/5
                    </span>
                  ) : (
                    <span className={cn("chip", status.tone)} title={status.text === "No score" ? "There wasn't enough evidence to score any area." : undefined}>{status.text}</span>
                  )}
                </span>
                {showWeakest && (
                  <span className="hidden text-[13px] md:block">
                    {weakest ? (
                      <>
                        {weakest.name} <span className={cn("font-mono text-xs", scoreTone(weakest.score))}>{weakest.score}/5</span>
                      </>
                    ) : (
                      <span className="text-ink/30">—</span>
                    )}
                  </span>
                )}
                <span className="hidden text-[13px] text-ink/60 md:block">{minutes === null ? <span className="text-ink/30">—</span> : `${minutes} min`}</span>
                <span className="hidden text-[13px] text-ink/50 md:block">{dateFormat.format(new Date(session.startedAt ?? session.createdAt))}</span>
              </Link>
              {onDelete && (
                <span className="w-[76px] shrink-0 pr-2 text-right">
                  {session.status !== "in-progress" && (
                    <button
                      type="button"
                      className="cursor-pointer rounded-md px-2.5 py-1 text-xs text-ink/45 transition-colors hover:bg-black/5 hover:text-red-700"
                      aria-label={`Delete ${describeSession(session)}`}
                      onClick={() => onDelete(session)}
                    >
                      Delete
                    </button>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
