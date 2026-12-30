import type { PlanDto } from "@interviewer/shared";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { goToStripe, spokenLine } from "@/lib/plan";
import { cn } from "@/lib/utils";

/** The same three things on both sides, so the eye can run straight across. */
const ROWS = ["Spoken", "Text chat", "Feedback"] as const;

function Rows({ values, dark = false }: { values: [string, string, string]; dark?: boolean }) {
  return (
    <dl className={cn("border-t text-sm", dark ? "border-white/15" : "hairline")}>
      {ROWS.map((name, i) => (
        <div key={name} className={cn("flex items-baseline gap-4 border-b py-3", dark ? "border-white/15" : "hairline")}>
          <dt className={cn("label w-20 flex-none", dark && "text-white/45")}>{name}</dt>
          <dd className={dark ? "text-white/90" : "text-ink/75"}>{values[i]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The free account's first spoken interviews as a row of slots: ink once used, hollow while still to come. */
function StarterMeter({ plan }: { plan: PlanDto }) {
  const { freeAtStart, started } = plan.spoken;
  if (freeAtStart > 6) return null;
  return (
    <div className="flex gap-1.5" role="img" aria-label={`${Math.min(started, freeAtStart)} of ${freeAtStart} used`}>
      {Array.from({ length: freeAtStart }, (_, i) => (
        <span key={i} className={cn("h-1.5 w-9 rounded-full", i < started ? "bg-ink" : "bg-black/[.09]")} />
      ))}
    </div>
  );
}

const pill =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-full px-6 font-label text-[13px] uppercase tracking-[.42px] transition-transform duration-200 hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:pointer-events-none disabled:opacity-50";

export function PlanPage() {
  const [params] = useSearchParams();
  const justSubscribed = params.get("subscribed") === "1";
  const [plan, setPlan] = useState<PlanDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    const load = () =>
      api.plan().then(
        (loaded) => {
          if (cancelled) return;
          setPlan(loaded);
          // Stripe tells the server a moment after it sends the person back here.
          if (justSubscribed && loaded.plan === "free" && tries++ < 10) window.setTimeout(load, 1500);
        },
        (err) => !cancelled && setError(errorMessage(err, "Couldn't load your plan.")),
      );
    void load();
    return () => {
      cancelled = true;
    };
  }, [justSubscribed]);

  const leave = (page: "checkout" | "portal") => {
    setLeaving(true);
    setError(null);
    goToStripe(page).catch((err) => {
      setError(errorMessage(err, "Couldn't open the payment page. Try again."));
      setLeaving(false);
    });
  };

  if (!plan) {
    return (
      <AppShell>
        <PageHeader title="Plan" />
        {error ? <ErrorText>{error}</ErrorText> : <Spinner />}
      </AppShell>
    );
  }

  const paid = plan.plan === "paid";
  const confirming = justSubscribed && !paid;
  const { freeAtStart, started } = plan.spoken;
  const inStarter = started < freeAtStart;

  let action: ReactNode;
  if (plan.comped) {
    action = <p className="text-sm text-white/65">On us. Nothing to pay or cancel.</p>;
  } else if (paid) {
    action = plan.canManage && (
      <button type="button" disabled={leaving} onClick={() => leave("portal")} className={cn(pill, "border border-white/30 text-white hover:border-white")}>
        Manage or cancel
      </button>
    );
  } else if (plan.billingAvailable) {
    action = (
      <button type="button" disabled={leaving || confirming} onClick={() => leave("checkout")} className={cn(pill, "bg-accent text-ink")}>
        {confirming ? "Confirming your payment…" : leaving ? "Opening…" : "Go unlimited"}
      </button>
    );
  } else {
    action = <p className="text-sm text-white/55">Not open yet.</p>;
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl">
        <PageHeader
          title={paid ? (justSubscribed ? "You're in. Practice as much as you like." : "You're on Unlimited") : "Practice out loud as often as you want"}
          sub={
            paid
              ? "Every spoken interview is open to you, any time."
              : "The interviews that help most are the ones you say out loud. Free gives you a few; Unlimited takes the limit away."
          }
        />

        {/* One sheet, two halves: where you are, and what Unlimited changes. */}
        <div className="panel grid overflow-hidden md:grid-cols-2">
          <section aria-label="Free" className={cn("flex flex-col p-7", paid && "opacity-60")}>
            <div className="flex h-6 items-center justify-between">
              <p className="label">Free</p>
              {!paid && <span className="chip text-ink/55">Your plan</span>}
            </div>
            <p className="mt-4 font-display text-[40px] font-medium leading-none tracking-[-.03em]">$0</p>
            <div className="mt-5 min-h-[52px] text-sm text-ink/70">
              {paid ? (
                <p>What you'd go back to if you cancel.</p>
              ) : (
                <>
                  {inStarter && <StarterMeter plan={plan} />}
                  <p className={cn(inStarter && "mt-2.5")}>{spokenLine(plan)}</p>
                </>
              )}
            </div>
            <div className="mt-5">
              <Rows values={[`First ${freeAtStart}, then one a week`, "Always open", "After every interview"]} />
            </div>
          </section>

          <section aria-label="Unlimited" className="flex flex-col bg-ink p-7 text-white">
            <div className="flex h-6 items-center justify-between">
              <p className="label text-white/50">Unlimited</p>
              {paid && <span className="chip chip-lime">Your plan</span>}
            </div>
            <p className="mt-4 font-display text-[40px] font-medium leading-none tracking-[-.03em]">
              ${plan.monthlyPrice}
              <span className="ml-2 font-sans text-[15px] font-normal tracking-normal text-white/55">a month</span>
            </p>
            <p className="mt-5 min-h-[52px] text-sm text-white/75">
              Run a spoken interview whenever you have forty minutes. Two in a day before the real one, if that's what you need.
            </p>
            <div className="mt-5">
              <Rows dark values={["As many as you want", "Always open", "After every interview"]} />
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
              {action}
              {!paid && plan.billingAvailable && <span className="text-[13px] text-white/50">Cancel any time. Refund within 7 days.</span>}
            </div>
          </section>
        </div>

        <ErrorText className="mt-4">{error}</ErrorText>
        <p className="mt-5 text-[13px] text-ink/50">
          Payment is taken by Stripe; we never see your card.{" "}
          <Link className="underline hover:text-ink" to="/terms">
            Terms and refunds
          </Link>
          .
          {!paid && plan.canManage && (
            <>
              {" "}
              <button type="button" className="underline hover:text-ink" disabled={leaving} onClick={() => leave("portal")}>
                See past payments
              </button>
            </>
          )}
        </p>
      </div>
    </AppShell>
  );
}
