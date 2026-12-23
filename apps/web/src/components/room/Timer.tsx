import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Counts down to the server's deadline. `offsetMs` is server time minus local time. */
export function Timer({ deadlineAt, offsetMs = 0, onExpire }: { deadlineAt: string; offsetMs?: number; onExpire?: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, new Date(deadlineAt).getTime() - (now + offsetMs));
  const expired = left === 0;
  useEffect(() => {
    if (expired) onExpire?.();
  }, [expired, onExpire]);
  const minutes = Math.floor(left / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);
  return (
    <span
      aria-label="Time left"
      className={cn(
        "rounded-full border px-3 py-1 font-mono text-xs tabular-nums",
        left < 2 * 60_000 ? "border-red-200 bg-red-50 text-red-700" : left < 10 * 60_000 ? "border-amber-200 bg-amber-50 text-amber-800" : "border-black/10 text-ink/70",
      )}
    >
      {minutes}:{seconds.toString().padStart(2, "0")}
    </span>
  );
}
