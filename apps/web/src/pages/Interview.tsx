import type { SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { AppShell, Spinner } from "@/components/AppShell";
import { Finished } from "@/components/interview/Finished";
import { Live } from "@/components/interview/Live";
import { Preflight } from "@/components/interview/Preflight";
import { Card } from "@/components/ui/card";
import { api, errorMessage } from "@/lib/api";

type Loaded = { id: string; session: SessionDto | null; error: string | null };

export function InterviewPage() {
  const { id = "" } = useParams();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let current = true;
    api.getSession(id).then(
      (session) => current && setLoaded({ id, session, error: null }),
      (err) => current && setLoaded({ id, session: null, error: errorMessage(err, "Couldn't load this interview.") }),
    );
    return () => {
      current = false;
    };
  }, [id]);

  // Ignore results for a previous id while the new one loads.
  const { session, error } = loaded?.id === id ? loaded : { session: null, error: null };
  const setSession = (next: SessionDto) => setLoaded({ id: next.id, session: next, error: null });
  const live = session?.status === "in-progress";

  return (
    <AppShell wide={live}>
      {!live && (
        <Link to="/practice" className="text-sm text-stone-600 hover:text-stone-900">
          ← All interviews
        </Link>
      )}
      {error ? (
        <Card className="mt-4">
          <h1 className="text-lg font-semibold">Interview not available</h1>
          <p className="mt-1 text-sm text-stone-600">{error}</p>
        </Card>
      ) : !session ? (
        <Spinner />
      ) : session.status === "created" ? (
        <Preflight session={session} onStarted={setSession} />
      ) : live ? (
        <Live key={session.id} session={session} onEnded={setSession} onChange={setSession} />
      ) : (
        <Finished session={session} onChange={setSession} />
      )}
    </AppShell>
  );
}
