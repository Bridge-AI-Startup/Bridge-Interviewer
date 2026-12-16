import { getMode, type SessionDto } from "@interviewer/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";

export function Preflight({ session, onStarted }: { session: SessionDto; onStarted: (s: SessionDto) => void }) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mode = getMode(session.mode);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      onStarted(await api.startSession(session.id, { channel: "text", recording: false }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview."));
      setStarting(false);
    }
  };

  return (
    <Card className="mx-auto mt-4 max-w-2xl">
      <h1 className="text-xl font-semibold capitalize">{describeSession(session)}</h1>
      <ol className="mt-6 space-y-2 text-sm">
        {mode.phases.map((phase) => (
          <li key={phase.id} className="flex justify-between border-b border-stone-100 pb-2">
            <span>{phase.name}</span>
            <span className="text-stone-500">{phase.targetMinutes} min</span>
          </li>
        ))}
      </ol>
      {error && <ErrorText className="mt-4">{error}</ErrorText>}
      <Button className="mt-6" disabled={starting} onClick={() => void start()}>
        {starting ? "Starting…" : "Start interview"}
      </Button>
    </Card>
  );
}
