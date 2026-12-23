import type { SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { AppShell, Spinner } from "@/components/AppShell";
import { SessionList } from "@/components/SessionList";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";

export function HistoryPage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
  }, []);

  const remove = async (session: SessionDto) => {
    if (!window.confirm(`Delete "${describeSession(session)}", its feedback and its recording? This can't be undone.`)) return;
    setError(null);
    try {
      await api.deleteSession(session.id);
      setSessions((prev) => prev?.filter((s) => s.id !== session.id) ?? null);
    } catch (err) {
      setError(errorMessage(err, "Couldn't delete that interview."));
    }
  };

  return (
    <AppShell>
      <h1 className="rise text-[clamp(34px,4.6vw,52px)] leading-[1.06] tracking-[-.02em]">History</h1>
      <p className="mb-9 mt-3 max-w-xl text-lg leading-snug text-ink/80">
        Every interview you've done, newest first. Recordings are deleted after 30 days; feedback stays until you delete
        it.
      </p>
      {error && <ErrorText className="mb-4">{error}</ErrorText>}
      {sessions ? <SessionList sessions={sessions} onDelete={(s) => void remove(s)} /> : !error && <Spinner />}
    </AppShell>
  );
}
