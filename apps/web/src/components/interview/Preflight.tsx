import { type Channel, type SessionDto, type SettingsDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { MicCheck } from "./MicCheck";

export function Preflight({ session, onStarted }: { session: SessionDto; onStarted: (s: SessionDto) => void }) {
  const [settings, setSettings] = useState<SettingsDto | null>(null);
  const [channel, setChannel] = useState<Channel>("text");
  const [micOk, setMicOk] = useState(false);
  const [record, setRecord] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.settings().then(
      (s) => {
        setSettings(s);
        if (s.voiceAvailable && s.engines.server) setChannel("voice");
      },
      () => setSettings(null),
    );
  }, []);

  // Spoken interviews are always Server-led. The Agent-led code stays until its removal is agreed.
  const voiceReady = Boolean(settings?.voiceAvailable && settings.engines.server);
  const canStart = !starting && (channel === "text" || micOk);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      onStarted(await api.startSession(session.id, { channel, recording: record, ...(channel === "voice" ? { engine: "server" } : {}) }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview."));
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-2xl">
    <Card className="space-y-7 p-7">
      <div>
        <p className="label">Before you start</p>
        <h1 className="mt-2 text-2xl capitalize leading-tight tracking-[-.01em]">{describeSession(session)}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/70">
          About {settings?.minutesPerInterview ?? 40} minutes. You'll talk through the problem, plan an approach, code it,
          test it and discuss its complexity. Explain your thinking as you go, as you would in a real interview.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="label mb-2.5">How do you want to talk?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["voice", "text"] as const).map((option) => {
            const disabled = option === "voice" && !voiceReady;
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-[10px] border p-3.5 text-sm transition-colors",
                  channel === option ? "border-accent bg-accent/[.04]" : "border-black/12 hover:border-black/30",
                  disabled && "cursor-not-allowed opacity-50",
                )}
              >
                <input type="radio" className="mt-0.5 accent-accent" name="channel" value={option} checked={channel === option} disabled={disabled} onChange={() => setChannel(option)} />
                <span>
                  <span className="block font-medium">{option === "voice" ? "Voice" : "Text chat"}</span>
                  <span className="text-ink/55">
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

      {settings?.recordingAvailable && (
        <label className="flex cursor-pointer gap-3 rounded-[10px] border border-black/12 p-3.5 text-sm transition-colors hover:border-black/30">
          <input type="checkbox" className="mt-0.5 accent-accent" checked={record} onChange={(e) => setRecord(e.target.checked)} />
          <span>
            <span className="block font-medium">Record my screen and voice for replay</span>
            <span className="text-ink/55">
              Optional. Lets you replay the moments your feedback points to. Only you can see it, it's deleted after 30
              days, and you can delete it any time. Your feedback doesn't depend on it.
            </span>
          </span>
        </label>
      )}

      {error && <ErrorText>{error}</ErrorText>}
      <Button disabled={!canStart} onClick={() => void start()}>
        {starting ? "Starting…" : "Start interview"}
      </Button>
    </Card>
    </div>
  );
}
