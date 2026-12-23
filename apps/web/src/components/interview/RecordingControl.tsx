import { Button } from "@/components/ui/button";
import type { useRecording } from "@/hooks/useRecording";

export function RecordingControl({ recording }: { recording: ReturnType<typeof useRecording> }) {
  const { state, error, start, stop } = recording;
  return (
    <span className="flex items-center gap-2 text-xs">
      {state === "recording" ? (
        <>
          <span className="chip chip-pulse text-red-600">Recording</span>
          <Button size="sm" variant="ghost" onClick={() => void stop()}>
            Stop
          </Button>
        </>
      ) : state === "stopped" ? (
        <span className="label">Recording saved</span>
      ) : (
        <Button size="sm" variant="outline" disabled={state === "starting"} onClick={() => void start()} title={error ?? undefined}>
          {state === "starting" ? "Choose what to share…" : "Start recording"}
        </Button>
      )}
      {error && state !== "recording" && <span className="max-w-56 text-ink/50">{error}</span>}
    </span>
  );
}
