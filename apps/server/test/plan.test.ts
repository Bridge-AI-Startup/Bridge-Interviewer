import { createHmac } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { StripeBilling, type BillingEvent, type BillingProvider, type Subscription } from "../src/billing/stripe";
import { query } from "../src/db/pool";
import { as, clock, coding, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

const DAY = 24 * 60 * 60_000;

/** Stands in for Stripe: hands out addresses and holds the subscriptions the test sets. */
class FakeBilling implements BillingProvider {
  subscriptions = new Map<string, Subscription>();
  checkouts: { userId: string; email: string | null; customerId: string | null }[] = [];
  async checkoutUrl(input: { userId: string; email: string | null; customerId: string | null }) {
    this.checkouts.push(input);
    return "https://stripe.test/checkout";
  }
  async portalUrl(customerId: string) {
    return `https://stripe.test/portal/${customerId}`;
  }
  async subscription(id: string) {
    const found = this.subscriptions.get(id);
    if (!found) throw new Error("no such subscription");
    return found;
  }
  cancelled: string[] = [];
  async cancelSubscription(id: string) {
    this.cancelled.push(id);
    const ended = { ...(await this.subscription(id)), status: "canceled" };
    this.subscriptions.set(id, ended);
    return ended;
  }
  readEvent(rawBody: Buffer, signature: string | undefined): BillingEvent {
    if (signature !== "good") throw new Error("bad signature");
    const event = JSON.parse(rawBody.toString("utf8"));
    return { type: event.type, object: event.data.object };
  }
}

function setup(freeSpokenInterviews = 3) {
  const billing = new FakeBilling();
  const app = makeApp(makeContext({ voice: new FakeVoice(), billing, limits: { interviewMinutes: 40, interviewsPerDay: 1000, freeSpokenInterviews } }));
  return { app, billing };
}
type App = ReturnType<typeof makeApp>;
const voice = { channel: "voice", engine: "server", recording: false };
const text = { channel: "text", recording: false };
async function start(app: App, body: object = voice, uid = "alice") {
  const id = (await request(app).post("/api/sessions").set(as(uid)).send(coding)).body.session.id as string;
  return request(app).post(`/api/sessions/${id}/start`).set(as(uid)).send(body);
}
const plan = async (app: App, uid = "alice") => (await request(app).get("/api/plan").set(as(uid))).body.plan;
const webhook = (app: App, type: string, object: object, signature = "good") =>
  request(app).post("/api/billing/webhook").set("stripe-signature", signature).set("Content-Type", "application/json").send(JSON.stringify({ type, data: { object } }));
/** Subscribes alice the way Stripe does: a finished checkout naming the subscription. */
async function subscribe(app: App, billing: FakeBilling, status = "active") {
  billing.subscriptions.set("sub_1", { id: "sub_1", customerId: "cus_1", status, userId: "alice" });
  return webhook(app, "checkout.session.completed", { subscription: "sub_1", client_reference_id: "alice", customer: "cus_1" });
}

describe("free spoken interviews", () => {
  it("gives the first three at any pace, then one a week", async () => {
    const { app } = setup();
    expect((await plan(app)).spoken).toEqual({ freeAtStart: 3, started: 0, left: 3, nextAt: null });
    for (let i = 0; i < 3; i++) expect((await start(app)).status).toBe(200);

    const refused = await start(app);
    expect(refused.status).toBe(429);
    expect(refused.body.error).toEqual({
      code: "spoken_limit_reached",
      message:
        "You've used your free spoken interviews. Your next one opens on December 23. Subscribe for unlimited spoken interviews, or do this one in text chat.",
    });
    expect((await plan(app)).spoken).toEqual({ freeAtStart: 3, started: 3, left: 0, nextAt: "2026-12-23T12:00:00.000Z" });

    clock.advance(7 * DAY - 1000);
    expect((await start(app)).status).toBe(429);
    clock.advance(1000);
    expect((await plan(app)).spoken.left).toBe(1);
    expect((await start(app)).status).toBe(200);
    // That was this week's: the next is a week from it.
    expect((await start(app)).status).toBe(429);
    clock.advance(7 * DAY);
    expect((await start(app)).status).toBe(200);
  });

  it("leaves text interviews and other people alone", async () => {
    const { app } = setup(1);
    expect((await start(app)).status).toBe(200);
    expect((await start(app)).status).toBe(429);
    expect((await start(app, text)).status).toBe(200);
    expect((await start(app, voice, "bob")).status).toBe(200);
  });

  it("holds when many start at once", async () => {
    const { app } = setup();
    const statuses = (await Promise.all(Array.from({ length: 6 }, () => start(app)))).map((r) => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 429, 429, 429]);
  });

  it("does not give one back when an interview is deleted", async () => {
    const { app } = setup(1);
    const started = await start(app);
    await request(app).post(`/api/sessions/${started.body.session.id}/end`).set(as("alice")).send({ reason: "abandoned" });
    expect((await request(app).delete(`/api/sessions/${started.body.session.id}`).set(as("alice"))).status).toBe(200);
    expect((await start(app)).status).toBe(429);
  });

  it("does not use one when the refused start was also over the daily limit", async () => {
    const billing = new FakeBilling();
    const app = makeApp(makeContext({ voice: new FakeVoice(), billing, limits: { interviewMinutes: 40, interviewsPerDay: 1, freeSpokenInterviews: 3 } }));
    const ids = [];
    for (let i = 0; i < 2; i++) ids.push((await request(app).post("/api/sessions").set(as("alice")).send(coding)).body.session.id);
    expect((await request(app).post(`/api/sessions/${ids[0]}/start`).set(as("alice")).send(voice)).status).toBe(200);
    expect((await request(app).post(`/api/sessions/${ids[1]}/start`).set(as("alice")).send(voice)).body.error.code).toBe("interview_limit_reached");
    expect((await plan(app)).spoken.left).toBe(2);
  });
});

describe("the subscription", () => {
  it("lifts the spoken limit once Stripe says checkout finished, and puts it back when the subscription ends", async () => {
    const { app, billing } = setup(1);
    expect((await start(app)).status).toBe(200);
    expect((await start(app)).status).toBe(429);

    expect((await subscribe(app, billing)).status).toBe(200);
    expect(await plan(app)).toMatchObject({ plan: "paid", canManage: true, monthlyPrice: 19, spoken: { left: null, nextAt: null } });
    for (let i = 0; i < 4; i++) expect((await start(app)).status).toBe(200);

    billing.subscriptions.set("sub_1", { id: "sub_1", customerId: "cus_1", status: "canceled", userId: "alice" });
    expect((await webhook(app, "customer.subscription.deleted", { id: "sub_1" })).status).toBe(200);
    expect(await plan(app)).toMatchObject({ plan: "free", canManage: true, spoken: { left: 0 } });
    expect((await start(app)).status).toBe(429);
  });

  it("ends the subscription at once when a payment is refunded in full, and not for a partial refund", async () => {
    const { app, billing } = setup(1);
    await subscribe(app, billing);
    expect((await start(app)).status).toBe(200);

    expect((await webhook(app, "charge.refunded", { customer: "cus_1", refunded: false, amount_refunded: 500 })).status).toBe(200);
    expect((await webhook(app, "charge.refunded", { customer: "cus_other", refunded: true })).status).toBe(200);
    expect(billing.cancelled).toEqual([]);
    expect((await plan(app)).plan).toBe("paid");

    expect((await webhook(app, "charge.refunded", { customer: "cus_1", refunded: true })).status).toBe(200);
    expect(billing.cancelled).toEqual(["sub_1"]);
    expect(await plan(app)).toMatchObject({ plan: "free", spoken: { left: 0 } });
    expect((await start(app)).status).toBe(429);

    // Stripe sending the refund again, or the subscription's own ending, changes nothing more.
    await webhook(app, "charge.refunded", { customer: "cus_1", refunded: true });
    await webhook(app, "customer.subscription.deleted", { id: "sub_1" });
    expect(billing.cancelled).toEqual(["sub_1"]);
    expect((await plan(app)).plan).toBe("free");
  });

  it("keeps the benefits while Stripe retries a failed card, and reads the state from Stripe, not the event", async () => {
    const { app, billing } = setup(1);
    await subscribe(app, billing, "past_due");
    expect((await plan(app)).plan).toBe("paid");
    // A late event claiming it is active changes nothing: Stripe says unpaid.
    billing.subscriptions.set("sub_1", { id: "sub_1", customerId: "cus_1", status: "unpaid", userId: "alice" });
    await webhook(app, "customer.subscription.updated", { id: "sub_1", status: "active" });
    expect((await plan(app)).plan).toBe("free");
  });

  it("finds the person from the subscription when the event doesn't name them", async () => {
    const { app, billing } = setup();
    billing.subscriptions.set("sub_9", { id: "sub_9", customerId: "cus_9", status: "active", userId: "bob" });
    await webhook(app, "customer.subscription.created", { id: "sub_9" });
    expect((await plan(app, "bob")).plan).toBe("paid");
    expect((await plan(app)).plan).toBe("free");
  });

  it("doesn't let an old subscription ending switch off a newer one", async () => {
    const { app, billing } = setup();
    await subscribe(app, billing);
    billing.subscriptions.set("sub_0", { id: "sub_0", customerId: "cus_1", status: "canceled", userId: "alice" });
    await webhook(app, "customer.subscription.deleted", { id: "sub_0" });
    expect((await plan(app)).plan).toBe("paid");
  });

  it("refuses webhooks Stripe didn't sign and ignores events it has no use for", async () => {
    const { app, billing } = setup();
    billing.subscriptions.set("sub_1", { id: "sub_1", customerId: "cus_1", status: "active", userId: "alice" });
    const forged = await webhook(app, "checkout.session.completed", { subscription: "sub_1", client_reference_id: "alice" }, "bad");
    expect(forged.status).toBe(400);
    expect((await plan(app)).plan).toBe("free");
    expect((await webhook(app, "invoice.paid", { id: "in_1" })).status).toBe(200);
  });

  it("sends people to Stripe to subscribe and to manage, with their own customer", async () => {
    const { app, billing } = setup();
    expect((await request(app).post("/api/billing/portal").set(as("alice"))).body.error.code).toBe("no_subscription");
    expect((await request(app).post("/api/billing/checkout").set(as("alice"))).body).toEqual({ url: "https://stripe.test/checkout" });
    expect(billing.checkouts).toEqual([{ userId: "alice", email: "alice@example.com", customerId: null }]);

    await subscribe(app, billing);
    expect((await request(app).post("/api/billing/checkout").set(as("alice"))).body.error.code).toBe("already_subscribed");
    expect((await request(app).post("/api/billing/portal").set(as("alice"))).body).toEqual({ url: "https://stripe.test/portal/cus_1" });
    expect((await request(app).post("/api/billing/checkout")).status).toBe(401);
  });

  it("is switched off without Stripe keys, and the free limit still holds", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice(), limits: { interviewMinutes: 40, interviewsPerDay: 1000, freeSpokenInterviews: 1 } }));
    expect(await plan(app)).toMatchObject({ plan: "free", billingAvailable: false, canManage: false });
    expect((await request(app).post("/api/billing/checkout").set(as("alice"))).status).toBe(503);
    expect((await webhook(app, "invoice.paid", {})).status).toBe(404);
    await start(app);
    const refused = await start(app);
    expect(refused.body.error.message).toBe("You've used your free spoken interviews. Your next one opens on December 23. You can do this one in text chat.");
  });
});

describe("an account given Unlimited", () => {
  const comp = (uid = "alice") =>
    query(`insert into billing (user_id, comped) values ($1, true) on conflict (user_id) do update set comped = true`, [uid]);

  it("has no spoken limit, pays nothing and can't be sent to checkout", async () => {
    const { app, billing } = setup(1);
    expect((await start(app)).status).toBe(200);
    expect((await start(app)).status).toBe(429);
    await comp();
    for (let i = 0; i < 3; i++) expect((await start(app)).status).toBe(200);
    expect(await plan(app)).toMatchObject({ plan: "paid", comped: true, canManage: false, spoken: { left: null, nextAt: null } });
    expect((await plan(app, "bob")).comped).toBe(false);

    const checkout = await request(app).post("/api/billing/checkout").set(as("alice"));
    expect(checkout.status).toBe(409);
    expect(billing.checkouts).toHaveLength(0);
  });

  it("keeps it when a subscription of theirs ends", async () => {
    const { app, billing } = setup(1);
    await subscribe(app, billing);
    expect((await plan(app)).comped).toBe(false);
    await comp();
    billing.subscriptions.set("sub_1", { id: "sub_1", customerId: "cus_1", status: "canceled", userId: "alice" });
    await webhook(app, "customer.subscription.deleted", { id: "sub_1" });
    expect(await plan(app)).toMatchObject({ plan: "paid", comped: true });
    for (let i = 0; i < 2; i++) expect((await start(app)).status).toBe(200);
  });
});

describe("Stripe's webhook signature", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  const stripe = new StripeBilling("sk_test_x", "whsec_test", "price_x", "http://localhost:5173", () => now);
  const body = Buffer.from(JSON.stringify({ type: "invoice.paid", data: { object: { id: "in_1" } } }));
  const sign = (seconds: number, secret = "whsec_test", payload = body) =>
    `t=${seconds},v1=${createHmac("sha256", secret).update(`${seconds}.`).update(payload).digest("hex")}`;
  const at = Math.floor(now.getTime() / 1000);

  it("reads an event signed with the secret", () => {
    expect(stripe.readEvent(body, sign(at))).toEqual({ type: "invoice.paid", object: { id: "in_1" } });
    // Stripe sends two signatures while a secret is being rolled.
    expect(stripe.readEvent(body, `${sign(at)},v1=${"0".repeat(64)}`).type).toBe("invoice.paid");
  });

  it("refuses a wrong secret, a changed body, an old timestamp and a missing header", () => {
    expect(() => stripe.readEvent(body, sign(at, "whsec_other"))).toThrow();
    expect(() => stripe.readEvent(Buffer.from(body.toString().replace("in_1", "in_2")), sign(at))).toThrow();
    expect(() => stripe.readEvent(body, sign(at - 301))).toThrow("too old");
    expect(() => stripe.readEvent(body, undefined)).toThrow();
    expect(() => stripe.readEvent(body, `t=${at},v1=zz`)).toThrow();
  });
});
