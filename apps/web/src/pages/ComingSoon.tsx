import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "@/lib/auth";
import { OPENS_AT } from "@/lib/soon";
import { Shader } from "@/pages/landing/Landing";

const two = (n: number) => String(n).padStart(2, "0");

/** Hours, minutes and seconds left until `until`, recounted every second. Hours run past 24. */
function useTimeLeft(until: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, Math.floor((until.getTime() - now) / 1000));
  return { hours: Math.floor(left / 3600), minutes: Math.floor(left / 60) % 60, seconds: left % 60, over: left === 0 };
}

function Tile({ value, unit }: { value: string; unit: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <span className="min-w-[2.1ch] bg-accent px-[.28em] py-[.14em] text-center font-display text-[clamp(46px,13vw,112px)] leading-none tracking-[-.04em] text-ink tabular-nums">
        {value}
      </span>
      <span className="font-label text-[11px] uppercase tracking-[.16em] text-white/55">{unit}</span>
    </div>
  );
}

/**
 * Shown in place of the app to anyone signed in before the site opens: the dark backdrop from the
 * foot of the landing page and a lime clock counting down to `OPENS_AT`.
 */
export function ComingSoonPage() {
  const { user, signOut } = useAuth();
  const { hours, minutes, seconds, over } = useTimeLeft(OPENS_AT);

  // The gate lifts by itself when the clock runs out: a reload lands in the app.
  useEffect(() => {
    if (over) window.location.reload();
  }, [over]);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#0b0a12] px-6 py-7 text-white sm:px-10">
      <div className="absolute inset-0 -z-10 [&_canvas]:absolute [&_canvas]:inset-0 [&_canvas]:block [&_canvas]:size-full">
        <Shader mode={2} />
      </div>

      <header className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-[19px]">
          <img src="/logo.png" alt="" width="32" height="32" className="size-8 object-cover invert" />
          Bridge
        </Link>
        <button type="button" onClick={() => void signOut()} className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
          Sign out
        </button>
      </header>

      <main className="flex flex-1 flex-col justify-center py-14">
        <p className="font-label text-[11px] uppercase tracking-[.16em] text-white/55">Opening in</p>
        <div className="mt-5 flex items-start gap-2.5 sm:gap-4" role="timer" aria-label={`${hours} hours, ${minutes} minutes left`}>
          <Tile value={two(hours)} unit="Hours" />
          <Tile value={two(minutes)} unit="Minutes" />
          <Tile value={two(seconds)} unit="Seconds" />
        </div>
        <h1 className="mt-12 max-w-[760px] text-[clamp(34px,6vw,76px)] leading-[1.02] tracking-[-.03em]">Almost ready for you.</h1>
        <p className="mt-5 max-w-[460px] text-[15px] leading-relaxed text-white/65">
          Your account is saved{user?.email ? ` under ${user.email}` : ""}. Come back when the clock runs out and your first interview will be waiting.
        </p>
      </main>
    </div>
  );
}
