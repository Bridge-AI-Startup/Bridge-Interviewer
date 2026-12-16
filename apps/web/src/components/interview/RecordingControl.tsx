import { Button } from "@/components/ui/button";
import type { useRecording } from "@/hooks/useRecording";

export function RecordingControl({ recording }: { recording: ReturnType<typeof useRecording> }) {
  const { state, error, start, stop } = recording;
  return (
    <span className="flex items-center gap-2 text-xs">
      {state === "recording" ? (
        <>
          <span className="flex items-center gap-1 text-red-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" aria-hidden /> Recording
          </span>
          <Button size="sm" variant="ghost" onClick={() => void stop()}>
            Stop
          </Button>
        </>
      ) : state === "stopped" ? (
        <span className="text-stone-500">Recording saved</span>
      ) : (
        <Button size="sm" variant="outline" disabled={state === "starting"} onClick={() => void start()} title={error ?? undefined}>
          {state === "starting" ? "Choose what to share…" : "Start recording"}
        </Button>
      )}
      {error && state !== "recording" && <span className="max-w-56 text-stone-500">{error}</span>}
    </span>
  );
}
