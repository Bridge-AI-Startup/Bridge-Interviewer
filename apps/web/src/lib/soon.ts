import { useEffect, useState } from "react";
import { api } from "./api";

/**
 * Until this moment the published site shows a "coming soon" page to everyone signed in who doesn't
 * have Unlimited (the founders' accounts have it). Move the date to move the opening; delete the
 * gate in `App.tsx` once the site is open.
 */
export const OPENS_AT = new Date("2027-01-03T23:10:00Z");

const LOCAL = ["localhost", "127.0.0.1", "[::1]"];

/** True on the published site while the clock is still running. Never on a developer's machine. */
export function closedForNow(): boolean {
  if (!import.meta.env.PROD) return false;
  const host = window.location.hostname;
  if (LOCAL.includes(host) || host.endsWith(".localhost")) return false;
  return Date.now() < OPENS_AT.getTime();
}

/**
 * Whether this signed-in person may use the app now: undefined while it is being checked.
 * Always true where the site isn't closed.
 */
export function useLetIn(userId: string | undefined): boolean | undefined {
  const [answer, setAnswer] = useState<{ userId: string; letIn: boolean } | null>(null);
  const closed = closedForNow();
  useEffect(() => {
    if (!closed || !userId) return;
    let cancelled = false;
    api.plan().then(
      (plan) => !cancelled && setAnswer({ userId, letIn: plan.plan === "paid" }),
      () => !cancelled && setAnswer({ userId, letIn: false }),
    );
    return () => {
      cancelled = true;
    };
  }, [closed, userId]);
  if (!closed) return true;
  return userId && answer?.userId === userId ? answer.letIn : undefined;
}
