import { createHmac, timingSafeEqual } from "node:crypto";

/** A Stripe subscription, cut down to what the app stores. */
export interface Subscription {
  id: string;
  customerId: string;
  /** Stripe's status: active, trialing, past_due, canceled, unpaid, incomplete and so on. */
  status: string;
  /** The app's user, saved on the subscription when checkout made it. */
  userId: string | null;
}

/** A webhook event, cut down to what the app acts on. */
export interface BillingEvent {
  type: string;
  object: Record<string, unknown>;
}

/** Takes payment for the subscription. Tests pass a fake. */
export interface BillingProvider {
  /** A Stripe-hosted page where this person subscribes. */
  checkoutUrl(input: { userId: string; email: string | null; customerId: string | null }): Promise<string>;
  /** A Stripe-hosted page where they change their card or cancel. */
  portalUrl(customerId: string): Promise<string>;
  /** The subscription as Stripe has it now. */
  subscription(id: string): Promise<Subscription>;
  /** Ends a subscription now, not at the end of the paid month. Returns it as Stripe has it afterwards. */
  cancelSubscription(id: string): Promise<Subscription>;
  /** Checks that Stripe sent this webhook body, and reads it. Throws if it didn't. */
  readEvent(rawBody: Buffer, signatureHeader: string | undefined): BillingEvent;
}

const API = "https://api.stripe.com/v1";
/** Stripe's own tolerance for how old a signed webhook may be. */
const MAX_EVENT_AGE_SECONDS = 300;

export class StripeBilling implements BillingProvider {
  constructor(
    private readonly secretKey: string,
    private readonly webhookSecret: string,
    private readonly priceId: string,
    private readonly webOrigin: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private async call(method: "GET" | "POST" | "DELETE", path: string, params?: Record<string, string>): Promise<Record<string, unknown>> {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.secretKey}`, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      body: params ? new URLSearchParams(params).toString() : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } } & Record<string, unknown>;
    if (!response.ok) throw new Error(`Stripe ${method} ${path} failed: ${response.status} ${body.error?.message ?? ""}`);
    return body;
  }

  async checkoutUrl({ userId, email, customerId }: { userId: string; email: string | null; customerId: string | null }): Promise<string> {
    const session = await this.call("POST", "/checkout/sessions", {
      mode: "subscription",
      "line_items[0][price]": this.priceId,
      "line_items[0][quantity]": "1",
      // Both carry the app's user id: the first on the checkout, the second on every later subscription event.
      client_reference_id: userId,
      "subscription_data[metadata][user_id]": userId,
      ...(customerId ? { customer: customerId } : email ? { customer_email: email } : {}),
      success_url: `${this.webOrigin}/plan?subscribed=1`,
      cancel_url: `${this.webOrigin}/plan`,
    });
    if (typeof session.url !== "string") throw new Error("Stripe returned no checkout address");
    return session.url;
  }

  async portalUrl(customerId: string): Promise<string> {
    const session = await this.call("POST", "/billing_portal/sessions", { customer: customerId, return_url: `${this.webOrigin}/plan` });
    if (typeof session.url !== "string") throw new Error("Stripe returned no portal address");
    return session.url;
  }

  async subscription(id: string): Promise<Subscription> {
    return this.read(await this.call("GET", `/subscriptions/${encodeURIComponent(id)}`));
  }

  async cancelSubscription(id: string): Promise<Subscription> {
    const now = await this.subscription(id);
    // Stripe refuses to cancel one that has already ended.
    if (now.status === "canceled" || now.status === "incomplete_expired") return now;
    return this.read(await this.call("DELETE", `/subscriptions/${encodeURIComponent(id)}`));
  }

  private read(found: Record<string, unknown>): Subscription {
    const customer = found.customer;
    return {
      id: String(found.id),
      customerId: typeof customer === "string" ? customer : String((customer as { id?: unknown } | null)?.id ?? ""),
      status: String(found.status),
      userId: ((found.metadata as Record<string, string> | null)?.user_id as string | undefined) ?? null,
    };
  }

  readEvent(rawBody: Buffer, signatureHeader: string | undefined): BillingEvent {
    // The header reads "t=<seconds>,v1=<signature>[,v1=<signature>]".
    const parts = (signatureHeader ?? "").split(",").map((part) => part.split("=") as [string, string | undefined]);
    const timestamp = parts.find(([key]) => key === "t")?.[1];
    const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value ?? "");
    if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) throw new Error("No Stripe signature");
    if (Math.abs(this.now().getTime() / 1000 - Number(timestamp)) > MAX_EVENT_AGE_SECONDS) throw new Error("Stripe signature is too old");
    const expected = createHmac("sha256", this.webhookSecret).update(`${timestamp}.`).update(rawBody).digest();
    const matches = signatures.some((signature) => {
      const given = Buffer.from(signature, "hex");
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
    if (!matches) throw new Error("Stripe signature does not match");
    const event = JSON.parse(rawBody.toString("utf8")) as { type?: unknown; data?: { object?: unknown } };
    if (typeof event.type !== "string" || !event.data || typeof event.data.object !== "object" || event.data.object === null) {
      throw new Error("Not a Stripe event");
    }
    return { type: event.type, object: event.data.object as Record<string, unknown> };
  }
}
