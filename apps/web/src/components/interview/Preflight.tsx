import { type Channel, type Engine, type SessionDto, type SettingsDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { MicCheck } from "./MicCheck";

const ENGINE_OPTIONS: { id: Engine; name: string; detail: string }[] = [
  { id: "agent", name: "Agent-led: the voice agent thinks", detail: "It runs the conversation and looks up your work when it needs to." },
  { id: "server", name: "Server-led: our server thinks", detail: "Every reply is written with your current code in front of it." },
];

export function Preflight({ session, onStarted }: { session: SessionDto; onStarted: (s: SessionDto) => void }) {
  const [settings, setSettings] = useState<SettingsDto | null>(null);
  const [channel, setChannel] = useState<Channel>("text");
  const [engine, setEngine] = useState<Engine>("agent");
  const [micOk, setMicOk] = useState(false);
  const [record, setRecord] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.settings().then(
      (s) => {
        setSettings(s);
        if (s.voiceAvailable) setChannel("voice");
      },
      () => setSettings(null),
    );
  }, []);

  const canStart = !starting && (channel === "text" || micOk);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      onStarted(await api.startSession(session.id, { channel, recording: record, ...(channel === "voice" ? { engine } : {}) }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview."));
      setStarting(false);
    }
  };

  return (
    <div className="frame rise mx-auto mt-6 max-w-2xl">
    <Card className="space-y-7 p-7">
      <div>
        <p className="label">Before you start</p>
        <h1 className="mt-2 text-[34px] capitalize leading-[1.08] tracking-[-.02em]">{describeSession(session)}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/70">
          About {settings?.minutesPerInterview ?? 40} minutes. You'll talk through the problem, plan an approach, code it,
          test it and discuss its complexity. Explain your thinking as you go, as you would in a real interview.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="label mb-2.5">How do you want to talk?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["voice", "text"] as const).map((option) => {
            const disabled = option === "voice" && !settings?.voiceAvailable;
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

      {channel === "voice" && (
        <fieldset className="space-y-2">
          <legend className="label mb-2.5">Who does the thinking? (we're comparing two designs)</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ENGINE_OPTIONS.map((option) => {
              const disabled = !settings?.engines?.[option.id];
              return (
                <label
                  key={option.id}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-[10px] border p-3.5 text-sm transition-colors",
                    engine === option.id ? "border-accent bg-accent/[.04]" : "border-black/12 hover:border-black/30",
                    disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <input type="radio" className="mt-0.5 accent-accent" name="engine" value={option.id} checked={engine === option.id} disabled={disabled} onChange={() => setEngine(option.id)} />
                  <span>
                    <span className="block font-medium">{option.name}</span>
                    <span className="text-ink/55">{disabled ? "Not set up on this server yet." : option.detail}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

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
