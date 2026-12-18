import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

// Short, so the server's copy of the code is current: it is the record the interviewer reads.
const SAVE_DELAY_MS = 500;
const backupKey = (sessionId: string) => `interview-code:${sessionId}`;

/**
 * Holds the editor's code. Saves it to the server at each short pause in
 * typing, so the interviewer and the evidence log see it, and
 * keeps a local copy so a reload doesn't lose work.
 */
export function useCodeSync(sessionId: string, serverCode: string | null, starter: string) {
  const [code, setCodeState] = useState(
    () => serverCode ?? localStorage.getItem(backupKey(sessionId)) ?? starter,
  );
  const lastSaved = useRef(serverCode ?? starter);
  const latest = useRef(code);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const value = latest.current;
    if (value === lastSaved.current) return;
    lastSaved.current = value;
    try {
      await api.saveCode(sessionId, value);
    } catch {
      lastSaved.current = ""; // Try again on the next change.
    }
  }, [sessionId]);

  const setCode = useCallback(
    (value: string) => {
      latest.current = value;
      setCodeState(value);
      localStorage.setItem(backupKey(sessionId), value);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush, sessionId],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const clearBackup = useCallback(() => localStorage.removeItem(backupKey(sessionId)), [sessionId]);

  return { code, setCode, flush, clearBackup, lastSaved };
}
