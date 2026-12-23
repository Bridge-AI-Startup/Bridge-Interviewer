import { MODES, type SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AppShell } from "@/components/AppShell";
import { ModeCard } from "@/components/ModeCard";
import { SessionList } from "@/components/SessionList";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";

const RECENT = 5;
// Only what can be started today. Modes still being built are not advertised.
const LIVE_MODES = MODES.filter((mode) => mode.status === "live");

export function HomePage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
  }, []);

  return (
    <AppShell>
      <div className="rise">
        <h1 className="text-[clamp(34px,4.6vw,52px)] leading-[1.06] tracking-[-.02em]">Practice an interview</h1>
        <p className="mt-3 max-w-xl text-lg leading-snug text-ink/80">
          The interviewer talks with you, watches you work and gives feedback afterwards.
        </p>
      </div>
      <div className="rise mt-9 space-y-5" style={{ animationDelay: "120ms" }}>
        {LIVE_MODES.map((mode) => (
          <ModeCard key={mode.id} mode={mode} />
        ))}
      </div>

      <div className="mb-4 mt-16 flex items-baseline justify-between">
        <h2 className="text-2xl">Your interviews</h2>
        {sessions && sessions.length > RECENT && (
          <Link to="/history" className="label transition-colors hover:text-ink">
            See all {sessions.length}
          </Link>
        )}
      </div>
      {error ? <ErrorText>{error}</ErrorText> : sessions ? <SessionList sessions={sessions.slice(0, RECENT)} /> : null}
    </AppShell>
  );
}
