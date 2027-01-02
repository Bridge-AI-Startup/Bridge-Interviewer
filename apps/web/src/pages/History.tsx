import type { SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { Progress } from "@/components/Progress";
import { SessionList } from "@/components/SessionList";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession, overallScore, progressByArea } from "@/lib/sessions";
import { LIVE_MODE } from "@/lib/start";

/** History: how it has been going in each feedback area, then every interview, newest first. */
export function HistoryPage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
  }, []);

  const remove = async (session: SessionDto) => {
    const name = session.problemTitle ? `${session.problemTitle} (${describeSession(session)})` : describeSession(session);
    if (!window.confirm(`Delete "${name}" and its feedback? This can't be undone.`)) return;
    setError(null);
    try {
      await api.deleteSession(session.id);
      setSessions((prev) => prev?.filter((s) => s.id !== session.id) ?? null);
    } catch (err) {
      setError(errorMessage(err, "Couldn't delete that interview."));
    }
  };

  const unstarted = sessions?.filter((s) => s.status === "created") ?? [];
  /** Clears out interviews that were set up and never started: they hold no work. */
  const clearUnstarted = async () => {
    if (!window.confirm(`Delete ${unstarted.length} interviews that were never started? This can't be undone.`)) return;
    setError(null);
    const done = await Promise.allSettled(unstarted.map((s) => api.deleteSession(s.id)));
    const gone = new Set(unstarted.filter((_, i) => done[i]?.status === "fulfilled").map((s) => s.id));
    setSessions((prev) => prev?.filter((s) => !gone.has(s.id)) ?? null);
    if (gone.size < unstarted.length) setError("Couldn't delete some of them. Try again.");
  };

  const finished = sessions?.filter((s) => s.status === "completed").length ?? 0;
  const mode = LIVE_MODE;

  return (
    <AppShell>
      <PageHeader
        title="History"
        sub={
          sessions
            ? `${finished} finished${unstarted.length > 0 ? `, ${unstarted.length} never started` : ""}. Each one stays until you delete it.`
            : "Every interview you've done, newest first."
        }
      >
        {unstarted.length > 1 && (
          <Button variant="outline" size="sm" onClick={() => void clearUnstarted()}>
            Clear {unstarted.length} never started
          </Button>
        )}
        <Link to="/problems">
          <Button size="sm">New interview</Button>
        </Link>
      </PageHeader>
      {error && <ErrorText className="mb-4">{error}</ErrorText>}
      {sessions && mode && finished > 0 && (
        <div className="mb-8">
          <Progress
            areas={progressByArea(sessions, mode.id)}
            interviews={sessions.filter((s) => s.mode === mode.id && overallScore(s) !== null).length}
          />
        </div>
      )}
      {sessions ? <SessionList sessions={sessions} onDelete={(s) => void remove(s)} /> : !error && <Spinner />}
    </AppShell>
  );
}
