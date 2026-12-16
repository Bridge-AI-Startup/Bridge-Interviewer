import { getMode, type SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { AppShell, Spinner } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
import { describeSession } from "@/lib/sessions";

type Loaded = { id: string; session: SessionDto | null; error: string | null };

export function InterviewPage() {
  const { id = "" } = useParams();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let current = true;
    api.getSession(id).then(
      (session) => current && setLoaded({ id, session, error: null }),
      (err) =>
        current &&
        setLoaded({
          id,
          session: null,
          error: err instanceof ApiError ? err.message : "Couldn't load this interview.",
        }),
    );
    return () => {
      current = false;
    };
  }, [id]);

  // Ignore results for a previous id while the new one loads.
  const { session, error } = loaded?.id === id ? loaded : { session: null, error: null };

  return (
    <AppShell>
      <Link to="/" className="text-sm text-stone-600 hover:text-stone-900">
        ← All interviews
      </Link>
      {error ? (
        <Card className="mt-4">
          <h1 className="text-lg font-semibold">Interview not available</h1>
          <p className="mt-1 text-sm text-stone-600">{error}</p>
        </Card>
      ) : !session ? (
        <Spinner />
      ) : (
        <Card className="mt-4">
          <h1 className="text-xl font-semibold capitalize">{describeSession(session)}</h1>
          <p className="mt-1 text-sm text-stone-600">
            Ready to start. The coding workspace and voice interviewer are being built next.
          </p>
          <ol className="mt-6 space-y-2 text-sm">
            {getMode(session.mode).phases.map((phase) => (
              <li key={phase.id} className="flex justify-between border-b border-stone-100 pb-2">
                <span>{phase.name}</span>
                <span className="text-stone-500">{phase.targetMinutes} min</span>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </AppShell>
  );
}
