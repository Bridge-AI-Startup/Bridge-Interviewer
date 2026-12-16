import { MODES, type SessionDto, type UsageDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AppShell } from "@/components/AppShell";
import { ModeCard } from "@/components/ModeCard";
import { SessionList } from "@/components/SessionList";
import { UsageBanner } from "@/components/UsageBanner";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";

const RECENT = 5;

export function HomePage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [usage, setUsage] = useState<UsageDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
    api.usage().then(setUsage, () => undefined);
  }, []);

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold">Practice an interview</h1>
      <p className="mb-6 mt-1 text-stone-600">
        The interviewer talks with you, watches you work and gives feedback afterwards.
      </p>
      {usage && <UsageBanner usage={usage} />}
      <div className="grid gap-4 md:grid-cols-3">
        {MODES.map((mode) => (
          <ModeCard key={mode.id} mode={mode} />
        ))}
      </div>

      <div className="mb-3 mt-12 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Your interviews</h2>
        {sessions && sessions.length > RECENT && (
          <Link to="/history" className="text-sm text-stone-600 hover:text-stone-900">
            See all {sessions.length}
          </Link>
        )}
      </div>
      {error ? <ErrorText>{error}</ErrorText> : sessions ? <SessionList sessions={sessions.slice(0, RECENT)} /> : null}
    </AppShell>
  );
}
