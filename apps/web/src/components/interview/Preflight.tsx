import { getMode, type Channel, type SessionDto, type UsageDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { MicCheck } from "./MicCheck";

export function Preflight({ session, onStarted }: { session: SessionDto; onStarted: (s: SessionDto) => void }) {
  const [usage, setUsage] = useState<UsageDto | null>(null);
  const [channel, setChannel] = useState<Channel>("text");
  const [micOk, setMicOk] = useState(false);
  const [record, setRecord] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mode = getMode(session.mode);

  useEffect(() => {
    api.usage().then(
      (u) => {
        setUsage(u);
        if (u.voiceAvailable) setChannel("voice");
      },
      () => setUsage(null),
    );
  }, []);

  const left = usage ? Math.max(0, usage.interviewsLimit - usage.interviewsUsed) : null;
  const canStart = !starting && left !== 0 && (channel === "text" || micOk);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      onStarted(await api.startSession(session.id, { channel, recording: record }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview."));
      setStarting(false);
    }
  };

  return (
    <Card className="mx-auto mt-4 max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold capitalize">{describeSession(session)}</h1>
        <p className="mt-1 text-sm text-stone-600">
          About {usage?.minutesPerInterview ?? 40} minutes. The interviewer will ask you to explain your thinking, so talk
          through what you're doing as you would in a real interview.
        </p>
      </div>

      <ol className="space-y-2 text-sm">
        {mode.phases.map((phase) => (
          <li key={phase.id} className="flex justify-between border-b border-stone-100 pb-2">
            <span>{phase.name}</span>
            <span className="text-stone-500">{phase.targetMinutes} min</span>
          </li>
        ))}
      </ol>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">How do you want to talk?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["voice", "text"] as const).map((option) => {
            const disabled = option === "voice" && !usage?.voiceAvailable;
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 text-sm",
                  channel === option ? "border-stone-900" : "border-stone-200",
                  disabled && "cursor-not-allowed opacity-50",
                )}
              >
                <input type="radio" name="channel" value={option} checked={channel === option} disabled={disabled} onChange={() => setChannel(option)} />
                <span>
                  <span className="block font-medium">{option === "voice" ? "Voice" : "Text chat"}</span>
                  <span className="text-stone-500">
                    {option === "voice"
                      ? disabled
                        ? "Voice isn't available on this server yet."
                        : "Talk out loud, like a real interview."
                      : "Type to the interviewer instead."}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {channel === "voice" && <MicCheck onResult={setMicOk} />}

      <label className="flex gap-3 rounded-lg border border-stone-200 p-3 text-sm">
        <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} />
        <span>
          <span className="block font-medium">Record my screen and voice for replay</span>
          <span className="text-stone-500">
            Optional. Lets you replay the moments your feedback points to. Only you can see it, it's deleted after 30
            days, and you can delete it any time. Your feedback doesn't depend on it.
          </span>
        </span>
      </label>

      {left !== null && (
        <p className="text-sm text-stone-600">
          {left === 0
            ? "You've used all your free practice interviews in the beta."
            : `This uses 1 of your ${left} remaining free interview${left === 1 ? "" : "s"}. Ending in the first two minutes gives it back.`}
        </p>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      <Button disabled={!canStart} onClick={() => void start()}>
        {starting ? "Starting…" : "Start interview"}
      </Button>
    </Card>
  );
}
