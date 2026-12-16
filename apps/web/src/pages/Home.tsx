import { MODES, type SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ModeCard } from "@/components/ModeCard";
import { SessionList } from "@/components/SessionList";
import { ErrorText } from "@/components/ui/field";
import { api, ApiError } from "@/lib/api";

export function HomePage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) =>
      setError(err instanceof ApiError ? err.message : "Couldn't load your interviews."),
    );
  }, []);

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold">Practice an interview</h1>
      <p className="mb-8 mt-1 text-stone-600">
        The interviewer talks with you, watches you work and gives feedback afterwards.
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {MODES.map((mode) => (
          <ModeCard key={mode.id} mode={mode} />
        ))}
      </div>

      <h2 className="mb-3 mt-12 text-lg font-semibold">Your interviews</h2>
      {error ? <ErrorText>{error}</ErrorText> : sessions ? <SessionList sessions={sessions} /> : null}
    </AppShell>
  );
}
