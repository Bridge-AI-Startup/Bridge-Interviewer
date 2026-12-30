import type { PlanDto } from "@interviewer/shared";
import { api } from "./api";

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric" });

/** One line on where a free account stands with spoken interviews. */
export function spokenLine(plan: PlanDto): string {
  const { left, nextAt, freeAtStart } = plan.spoken;
  if (left === null) return "Unlimited spoken interviews.";
  if (nextAt) return `Your next free spoken interview opens on ${day(nextAt)}.`;
  if (left > 1) return `${left} of your first ${freeAtStart} free spoken interviews left.`;
  return "1 free spoken interview left.";
}

/** Sends the browser to one of Stripe's pages. Rejects if the server can't give its address. */
export async function goToStripe(page: "checkout" | "portal"): Promise<void> {
  window.location.assign(await (page === "checkout" ? api.checkout() : api.billingPortal()));
}
