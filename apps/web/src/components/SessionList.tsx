import type { SessionDto } from "@interviewer/shared";
import { Link } from "react-router";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function statusLabel(session: SessionDto): { text: string; tone: string } {
  if (session.status === "in-progress") return { text: "In progress", tone: "chip-pulse text-amber-700" };
  if (session.status === "created") return { text: "Not started", tone: "chip-hollow text-ink/50" };
  if (session.status === "abandoned") return { text: "Cancelled", tone: "chip-hollow text-ink/40" };
  if (session.report.status === "ready") return { text: "Feedback ready", tone: "text-pass" };
  if (session.report.status === "failed") return { text: "Feedback failed", tone: "text-red-600" };
  return { text: "Writing feedback", tone: "chip-pulse text-accent" };
}

export function SessionList({ sessions, onDelete }: { sessions: SessionDto[]; onDelete?: (session: SessionDto) => void }) {
  if (sessions.length === 0) {
    return <p className="text-sm text-ink/55">No interviews yet. Pick one above to start.</p>;
  }
  return (
    <ul className="panel divide-y divide-black/[.07] overflow-hidden">
      {sessions.map((session) => {
        const status = statusLabel(session);
        return (
          <li key={session.id} className="flex items-center gap-2 pr-2 transition-colors hover:bg-black/[.025]">
            <Link to={`/interviews/${session.id}`} className="flex flex-1 flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm">
              <span>
                <span className="font-medium capitalize">{describeSession(session)}</span>
                {session.problemTitle && <span className="text-ink/55"> · {session.problemTitle}</span>}
              </span>
              <span className="flex items-center gap-5">
                <span className={cn("chip", status.tone)}>{status.text}</span>
                <span className="font-mono text-[11px] text-ink/45">{dateFormat.format(new Date(session.createdAt))}</span>
              </span>
            </Link>
            {onDelete && session.status !== "in-progress" && (
              <button
                type="button"
                className="label cursor-pointer rounded-full px-2.5 py-1 transition-colors hover:bg-black/5 hover:text-ink"
                aria-label={`Delete ${describeSession(session)}`}
                onClick={() => onDelete(session)}
              >
                Delete
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
