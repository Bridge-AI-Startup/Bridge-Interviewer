import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  acquireMicrophone,
  listenForSpeech,
  METER_RMS_FULL,
  micProblemCopy,
  probeVoiceService,
  stopMediaStream,
  type MicProblem,
} from "@/lib/micCheck";

type State = { kind: "idle" } | { kind: "listening" } | { kind: "ok" } | { kind: "failed"; reason: MicProblem };

export function MicCheck({ onResult }: { onResult: (ok: boolean) => void }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [level, setLevel] = useState(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const run = async () => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setState({ kind: "listening" });
    onResult(false);
    const [mic, reachable] = await Promise.all([acquireMicrophone(), probeVoiceService()]);
    if (!mic.ok) return setState({ kind: "failed", reason: mic.reason });
    try {
      const heard = await listenForSpeech(mic.stream, { signal: controller.signal, onLevel: setLevel });
      if (!heard.ok) return setState({ kind: "failed", reason: heard.reason });
      if (!reachable) return setState({ kind: "failed", reason: "blocked" });
      setState({ kind: "ok" });
      onResult(true);
    } finally {
      stopMediaStream(mic.stream);
      setLevel(0);
    }
  };

  const copy = state.kind === "failed" ? micProblemCopy(state.reason) : null;
  return (
    <div className="space-y-3 rounded-[10px] border border-black/10 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Microphone check</p>
          <p className="text-[13px] text-ink/55">
            {state.kind === "listening" ? "Say something, like \"testing, one two\"." : state.kind === "ok" ? "We can hear you." : "Make sure the interviewer can hear you."}
          </p>
        </div>
        <Button size="sm" variant={state.kind === "ok" ? "ghost" : "outline"} disabled={state.kind === "listening"} onClick={() => void run()}>
          {state.kind === "ok" ? "Check again" : state.kind === "listening" ? "Listening…" : "Check mic"}
        </Button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-black/[.06]" aria-hidden>
        <div className="h-full rounded-full bg-accent transition-[width] duration-75" style={{ width: `${Math.min(100, (level / METER_RMS_FULL) * 100)}%` }} />
      </div>
      {copy && (
        <div role="alert" className="text-sm">
          <p className="font-medium text-red-700">{copy.title}</p>
          <p className="text-ink/60">{copy.body}</p>
        </div>
      )}
    </div>
  );
}
