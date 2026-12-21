import type { LiveState } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

const POLL_MS = 2000;

/**
 * Polls the server's view of the interview: phase, clock, hints and the
 * director's next move. `offsetMs` is server time minus local time.
 */
export function useLiveState(sessionId: string) {
  const [live, setLive] = useState<LiveState | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    const sentAt = Date.now();
    try {
      const state = await api.live(sessionId);
      const receivedAt = Date.now();
      setOffsetMs(new Date(state.serverNow).getTime() - (sentAt + receivedAt) / 2);
      setLive(state);
      return state;
    } catch {
      return null; // Try again on the next tick.
    }
  }, [sessionId]);

  useEffect(() => {
    let stopped = false;
    const loop = async () => {
      await refresh();
      if (!stopped) timer.current = window.setTimeout(() => void loop(), POLL_MS);
    };
    void loop();
    return () => {
      stopped = true;
      window.clearTimeout(timer.current);
    };
  }, [refresh]);

  return { live, offsetMs, refresh };
}
