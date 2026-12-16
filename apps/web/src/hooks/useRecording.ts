import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

export type RecordingState = "off" | "starting" | "recording" | "stopped" | "failed";

const CHUNK_MS = 10_000;

function pickMimeType() {
  for (const type of ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/**
 * Optional screen and mic recording, adapted from old Bridge's
 * useScreenCapture and useVideoRecording. Chunks upload every 10 seconds, in
 * order. Stopping the share stops the recording, never the interview.
 */
export function useRecording(sessionId: string) {
  const [state, setState] = useState<RecordingState>("off");
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const streams = useRef<MediaStream[]>([]);
  const index = useRef(0);
  const uploads = useRef<Promise<void>>(Promise.resolve());

  const release = () => {
    streams.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streams.current = [];
  };

  const stop = useCallback(async () => {
    const active = recorder.current;
    recorder.current = null;
    if (active && active.state !== "inactive") {
      await new Promise<void>((resolve) => {
        active.addEventListener("stop", () => resolve(), { once: true });
        active.stop();
      });
    }
    release();
    await uploads.current;
    if (active) {
      setState("stopped");
      await api.recordingFinish(sessionId).catch(() => undefined);
    }
  }, [sessionId]);

  const start = useCallback(async () => {
    setError(null);
    setState("starting");
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 10 },
        audio: false,
        // Chrome: offer this tab first.
        preferCurrentTab: true,
      } as DisplayMediaStreamOptions);
      streams.current.push(screen);
      const tracks = [...screen.getVideoTracks()];
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        streams.current.push(mic);
        tracks.push(...mic.getAudioTracks());
      } catch {
        // Record the screen alone if the mic isn't available.
      }
      const { nextIndex } = await api.recordingStart(sessionId);
      index.current = nextIndex;
      const mimeType = pickMimeType();
      const media = new MediaRecorder(new MediaStream(tracks), { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 600_000 });
      media.addEventListener("dataavailable", (event) => {
        if (event.data.size === 0) return;
        const n = index.current++;
        uploads.current = uploads.current.then(() =>
          api.uploadChunk(sessionId, n, event.data).catch((err: Error) => {
            setError(err.message);
            setState("failed");
          }),
        );
      });
      screen.getVideoTracks()[0]?.addEventListener("ended", () => void stop());
      media.start(CHUNK_MS);
      recorder.current = media;
      setState("recording");
    } catch (err) {
      release();
      setState("off");
      setError((err as Error)?.name === "NotAllowedError" ? "Screen sharing was cancelled. The interview continues without a recording." : "Couldn't start the recording.");
    }
  }, [sessionId, stop]);

  useEffect(
    () => () => {
      recorder.current?.stop();
      release();
    },
    [],
  );

  return { state, error, start, stop };
}
