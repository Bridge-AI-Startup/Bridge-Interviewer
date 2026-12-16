import type { SessionDto } from "@interviewer/shared";
import { Link } from "react-router";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function statusLabel(session: SessionDto): { text: string; tone: string } {
  if (session.status === "in-progress") return { text: "In progress", tone: "bg-amber-100 text-amber-900" };
  if (session.status === "created") return { text: "Not started", tone: "bg-stone-100 text-stone-600" };
  if (session.status === "abandoned") return { text: "Cancelled", tone: "bg-stone-100 text-stone-500" };
  if (session.report.status === "ready") return { text: "Feedback ready", tone: "bg-emerald-100 text-emerald-800" };
  if (session.report.status === "failed") return { text: "Feedback failed", tone: "bg-red-100 text-red-800" };
  return { text: "Writing feedback", tone: "bg-stone-100 text-stone-600" };
}

export function SessionList({ sessions, onDelete }: { sessions: SessionDto[]; onDelete?: (session: SessionDto) => void }) {
  if (sessions.length === 0) {
    return <p className="text-sm text-stone-500">No interviews yet. Pick one above to start.</p>;
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
      {sessions.map((session) => {
        const status = statusLabel(session);
        return (
          <li key={session.id} className="flex items-center gap-2 pr-2 hover:bg-stone-50">
            <Link to={`/interviews/${session.id}`} className="flex flex-1 flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                <span className="capitalize">{describeSession(session)}</span>
                {session.problemTitle && <span className="text-stone-500"> · {session.problemTitle}</span>}
              </span>
              <span className="flex items-center gap-3">
                <span className={cn("rounded-full px-2 py-0.5 text-xs", status.tone)}>{status.text}</span>
                <span className="text-stone-500">{dateFormat.format(new Date(session.createdAt))}</span>
              </span>
            </Link>
            {onDelete && session.status !== "in-progress" && (
              <button
                type="button"
                className="rounded px-2 py-1 text-xs text-stone-500 hover:bg-stone-200 hover:text-stone-900"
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
