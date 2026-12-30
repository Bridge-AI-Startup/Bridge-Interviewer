import type { PlanDto } from "@interviewer/shared";
import type { SignedInUser } from "../auth/supabase";
import type { BillingEvent, Subscription } from "../billing/stripe";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import { query } from "../db/pool";

/** Dollars a month. The amount charged is the Stripe price's; this is what the app shows. */
export const MONTHLY_PRICE = 19;
const WEEK_MS = 7 * 24 * 60 * 60_000;
/** Stripe statuses that keep the subscription's benefits. past_due is Stripe still retrying the card. */
const PAID_STATUSES = ["active", "trialing", "past_due"];

interface BillingRow {
  spoken_started: number;
  last_spoken_at: Date | null;
  stripe_customer_id: string | null;
  subscription_status: string | null;
  comped: boolean;
}

async function billingRow(userId: string): Promise<BillingRow | null> {
  const found = await query<BillingRow>(
    `select spoken_started, last_spoken_at, stripe_customer_id, subscription_status, comped from billing where user_id = $1`,
    [userId],
  );
  return found.rows[0] ?? null;
}

const subscribed = (row: BillingRow | null) => Boolean(row?.subscription_status && PAID_STATUSES.includes(row.subscription_status));
/** Unlimited: a running subscription, or an account we gave it to (`comped`, set by hand in the database). */
const isPaid = (row: BillingRow | null) => subscribed(row) || Boolean(row?.comped);

/** When a free account that has used its first interviews gets the next one. Null: it can start one now. */
function nextFreeAt(row: BillingRow | null, freeAtStart: number, now: Date): Date | null {
  if (!row || row.spoken_started < freeAtStart || !row.last_spoken_at) return null;
  const next = new Date(row.last_spoken_at.getTime() + WEEK_MS);
  return next > now ? next : null;
}

export async function getPlan(ctx: ServerContext, userId: string): Promise<PlanDto> {
  const row = await billingRow(userId);
  const freeAtStart = ctx.limits.freeSpokenInterviews;
  const paid = isPaid(row);
  const next = paid ? null : nextFreeAt(row, freeAtStart, ctx.now());
  const started = row?.spoken_started ?? 0;
  return {
    plan: paid ? "paid" : "free",
    comped: Boolean(row?.comped) && !subscribed(row),
    billingAvailable: Boolean(ctx.billing),
    monthlyPrice: MONTHLY_PRICE,
    canManage: Boolean(ctx.billing && row?.stripe_customer_id),
    spoken: {
      freeAtStart,
      started,
      left: paid ? null : started < freeAtStart ? freeAtStart - started : next ? 0 : 1,
      nextAt: next?.toISOString() ?? null,
    },
  };
}

const day = (date: Date) => date.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/**
 * Uses one spoken interview. Subscribers and comped accounts always can. A free account can for its first few,
 * then once a week. One statement, so starts arriving together can't pass the limit.
 */
export async function reserveSpoken(ctx: ServerContext, userId: string, now: Date): Promise<void> {
  const free = ctx.limits.freeSpokenInterviews;
  const taken = await query(
    `insert into billing (user_id, spoken_started, last_spoken_at) values ($1, 1, $2)
     on conflict (user_id) do update
       set spoken_started = billing.spoken_started + 1, prev_spoken_at = billing.last_spoken_at, last_spoken_at = $2, updated_at = now()
       where billing.comped or billing.subscription_status = any($3) or billing.spoken_started < $4
          or billing.last_spoken_at is null or billing.last_spoken_at <= $2::timestamptz - interval '7 days'
     returning 1`,
    [userId, now, PAID_STATUSES, free],
  );
  if (taken.rowCount) return;
  const next = nextFreeAt(await billingRow(userId), free, now);
  throw new HttpError(
    429,
    "spoken_limit_reached",
    `You've used your free spoken interviews. Your next one opens ${next ? `on ${day(next)}` : "soon"}. ` +
      (ctx.billing ? "Subscribe for unlimited spoken interviews, or do this one in text chat." : "You can do this one in text chat."),
  );
}

/** Gives back a spoken interview that never started. */
export async function releaseSpoken(userId: string): Promise<void> {
  await query(
    `update billing set spoken_started = spoken_started - 1, last_spoken_at = prev_spoken_at, updated_at = now()
     where user_id = $1 and spoken_started > 0`,
    [userId],
  );
}

const billingOff = () => new HttpError(503, "billing_not_configured", "Subscriptions aren't set up on this server yet.");

/** The address of Stripe's checkout page for this person. */
export async function startCheckout(ctx: ServerContext, user: SignedInUser): Promise<string> {
  if (!ctx.billing) throw billingOff();
  const row = await billingRow(user.uid);
  if (subscribed(row)) throw new HttpError(409, "already_subscribed", "You're already subscribed.");
  if (row?.comped) throw new HttpError(409, "already_subscribed", "This account already has Unlimited.");
  return ctx.billing.checkoutUrl({ userId: user.uid, email: user.email, customerId: row?.stripe_customer_id ?? null });
}

/** The address of Stripe's page for changing a card or cancelling. */
export async function openPortal(ctx: ServerContext, userId: string): Promise<string> {
  if (!ctx.billing) throw billingOff();
  const row = await billingRow(userId);
  if (!row?.stripe_customer_id) throw new HttpError(409, "no_subscription", "You don't have a subscription to manage.");
  return ctx.billing.portalUrl(row.stripe_customer_id);
}

const text = (value: unknown) => (typeof value === "string" && value ? value : null);

/**
 * Acts on a Stripe webhook: a subscription changing, or a payment refunded. Events can arrive late, twice or out of order, so the event only
 * says which subscription changed: its state is read from Stripe again before saving.
 */
export async function handleBillingEvent(ctx: ServerContext, event: BillingEvent): Promise<void> {
  if (!ctx.billing) return;
  if (event.type === "charge.refunded") return endOnRefund(ctx, event);
  let subscriptionId: string | null = null;
  let userId: string | null = null;
  if (event.type === "checkout.session.completed") {
    subscriptionId = text(event.object.subscription);
    userId = text(event.object.client_reference_id);
  } else if (event.type.startsWith("customer.subscription.")) {
    subscriptionId = text(event.object.id);
  }
  if (!subscriptionId) return;

  const subscription = await ctx.billing.subscription(subscriptionId);
  userId ??= subscription.userId;
  if (!userId) {
    const known = await query<{ user_id: string }>(`select user_id from billing where stripe_customer_id = $1`, [subscription.customerId]);
    userId = known.rows[0]?.user_id ?? null;
  }
  if (!userId) {
    console.warn(`[billing] ${event.type} for subscription ${subscription.id} names no user of this app; ignored`);
    return;
  }
  await saveSubscription(userId, subscription);
}

/**
 * A payment refunded in full ends that customer's subscription at once, so nobody keeps Unlimited
 * after getting their money back. A partial refund changes nothing.
 */
async function endOnRefund(ctx: ServerContext, event: BillingEvent): Promise<void> {
  const customerId = text(event.object.customer);
  if (!ctx.billing || event.object.refunded !== true || !customerId) return;
  const found = await query<{ user_id: string; stripe_subscription_id: string | null }>(
    `select user_id, stripe_subscription_id from billing where stripe_customer_id = $1 and subscription_status = any($2)`,
    [customerId, PAID_STATUSES],
  );
  const row = found.rows[0];
  if (!row?.stripe_subscription_id) return;
  const ended = await ctx.billing.cancelSubscription(row.stripe_subscription_id);
  console.log(`[billing] a full refund ended subscription ${ended.id}`);
  await saveSubscription(row.user_id, ended);
}

async function saveSubscription(userId: string, subscription: Subscription): Promise<void> {
  // An ended subscription must not switch off a newer one the same person has since started.
  await query(
    `insert into billing (user_id, stripe_customer_id, stripe_subscription_id, subscription_status) values ($1, $2, $3, $4)
     on conflict (user_id) do update
       set stripe_customer_id = $2, stripe_subscription_id = $3, subscription_status = $4, updated_at = now()
       where billing.stripe_subscription_id is null or billing.stripe_subscription_id = $3
          or $4 = any($5) or not (billing.subscription_status = any($5))`,
    [userId, subscription.customerId, subscription.id, subscription.status, PAID_STATUSES],
  );
}
