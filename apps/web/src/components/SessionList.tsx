import type { SessionDto } from "@interviewer/shared";
import { Link } from "react-router";
import { describeSession } from "@/lib/sessions";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function SessionList({ sessions }: { sessions: SessionDto[] }) {
  if (sessions.length === 0) {
    return <p className="text-sm text-stone-500">No interviews yet. Pick one above to start.</p>;
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
      {sessions.map((session) => (
        <li key={session.id}>
          <Link
            to={`/interviews/${session.id}`}
            className="flex items-center justify-between px-4 py-3 text-sm hover:bg-stone-50"
          >
            <span className="capitalize">{describeSession(session)}</span>
            <span className="text-stone-500">{dateFormat.format(new Date(session.createdAt))}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
