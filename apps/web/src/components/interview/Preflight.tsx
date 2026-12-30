import { type Channel, type PlanDto, type SessionDto, type SettingsDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, ApiError, errorMessage } from "@/lib/api";
import { spokenLine } from "@/lib/plan";
import { describeSession } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import { MicCheck } from "./MicCheck";

export function Preflight({ session, onStarted }: { session: SessionDto; onStarted: (s: SessionDto) => void }) {
  const [settings, setSettings] = useState<SettingsDto | null>(null);
  const [plan, setPlan] = useState<PlanDto | null>(null);
  const [channel, setChannel] = useState<Channel>("text");
  const [micOk, setMicOk] = useState(false);
  const [record, setRecord] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Both, before choosing: voice is the default only when the server has it and the account has one left.
    Promise.all([api.settings(), api.plan().catch(() => null)]).then(
      ([s, p]) => {
        setSettings(s);
        setPlan(p);
        if (s.voiceAvailable && s.engines.server && p?.spoken.left !== 0) setChannel("voice");
      },
      () => setSettings(null),
    );
  }, []);

  // Spoken interviews are always Server-led. The Agent-led code stays until its removal is agreed.
  const voiceReady = Boolean(settings?.voiceAvailable && settings.engines.server);
  /** A free account that has used its spoken interviews for now. */
  const spokenUsedUp = voiceReady && plan?.spoken.left === 0;
  const canStart = !starting && (channel === "text" || micOk);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      onStarted(await api.startSession(session.id, { channel, recording: record, ...(channel === "voice" ? { engine: "server" } : {}) }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview."));
      setStarting(false);
      // Used up since this screen loaded, in another tab perhaps: show what the account has now.
      if (err instanceof ApiError && err.code === "spoken_limit_reached") {
        setChannel("text");
        api.plan().then(setPlan, () => undefined);
      }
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
            const disabled = option === "voice" && (!voiceReady || spokenUsedUp);
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-[10px] border p-3.5 text-sm transition-colors",
                  channel === option ? "border-ink bg-accent/25" : "border-black/12 hover:border-black/30",
                  disabled && "cursor-not-allowed opacity-50",
                )}
              >
                <input type="radio" className="mt-0.5 accent-ink" name="channel" value={option} checked={channel === option} disabled={disabled} onChange={() => setChannel(option)} />
                <span>
                  <span className="block font-medium">{option === "voice" ? "Voice" : "Text chat"}</span>
                  <span className="text-ink/55">
                    {option === "voice"
                      ? !voiceReady
                        ? "Voice isn't available on this server yet."
                        : spokenUsedUp
                          ? "You've used your free spoken interviews for now."
                          : "Talk out loud, like a real interview."
                      : "Type to the interviewer instead."}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {voiceReady && plan && plan.plan === "free" && (
          <p className="pt-1 text-sm text-ink/55">
            {spokenLine(plan)}{" "}
            {plan.billingAvailable && (
              <Link to="/plan" className="text-ink underline">
                {spokenUsedUp ? `Unlimited for $${plan.monthlyPrice} a month` : "See plans"}
              </Link>
            )}
          </p>
        )}
      </fieldset>

      {channel === "voice" && <MicCheck onResult={setMicOk} />}

      {settings?.recordingAvailable && (
        <label className="flex cursor-pointer gap-3 rounded-[10px] border border-black/12 p-3.5 text-sm transition-colors hover:border-black/30">
          <input type="checkbox" className="mt-0.5 accent-ink" checked={record} onChange={(e) => setRecord(e.target.checked)} />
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
