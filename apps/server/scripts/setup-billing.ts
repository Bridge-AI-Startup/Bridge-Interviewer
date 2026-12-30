/**
 * Makes the subscription in Stripe, once per Stripe mode (test or live):
 *   npm run setup:billing -w @interviewer/server
 *
 * Needs STRIPE_SECRET_KEY in apps/server/.env. Makes the product and its monthly
 * price if they aren't there yet, and prints STRIPE_PRICE_ID. Safe to run again.
 *
 * With BILLING_WEBHOOK_URL=https://<api address>/api/billing/webhook it also makes
 * the webhook Stripe calls on a deployed server, and prints STRIPE_WEBHOOK_SECRET
 * (Stripe shows that secret only once). On your own machine use the Stripe CLI instead:
 *   stripe listen --forward-to localhost:4000/api/billing/webhook
 */
import { MONTHLY_PRICE } from "../src/services/plan";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Set STRIPE_SECRET_KEY in apps/server/.env first.");
const webhookUrl = process.env.BILLING_WEBHOOK_URL;
/** Finds the price again on later runs, whatever its id. */
const LOOKUP_KEY = "bridge_unlimited_monthly";
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "charge.refunded"];

async function call(method: "GET" | "POST", path: string, params?: [string, string][]) {
  const query = method === "GET" && params ? `?${new URLSearchParams(params)}` : "";
  const response = await fetch(`https://api.stripe.com/v1${path}${query}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: method === "POST" && params ? new URLSearchParams(params).toString() : undefined,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Stripe's replies, read loosely in a one-off script.
  const body = (await response.json()) as Record<string, any>;
  if (!response.ok) throw new Error(`Stripe ${method} ${path} failed: ${response.status} ${body.error?.message ?? ""}`);
  return body;
}

const mode = key.startsWith("sk_live_") || key.startsWith("rk_live_") ? "LIVE" : "test";
console.log(`Stripe ${mode} mode.`);

const existing = (await call("GET", "/prices", [["lookup_keys[]", LOOKUP_KEY], ["active", "true"]])).data[0];
let priceId: string;
if (existing) {
  priceId = existing.id;
  console.log(`The price is already there: $${existing.unit_amount / 100} a ${existing.recurring?.interval}.`);
  if (existing.unit_amount !== MONTHLY_PRICE * 100) console.warn(`Warning: the app shows $${MONTHLY_PRICE} a month (MONTHLY_PRICE in services/plan.ts).`);
} else {
  const product = await call("POST", "/products", [["name", "Bridge Unlimited"], ["description", "Unlimited practice interviews, spoken and typed."]]);
  const price = await call("POST", "/prices", [
    ["product", product.id],
    ["currency", "usd"],
    ["unit_amount", String(MONTHLY_PRICE * 100)],
    ["recurring[interval]", "month"],
    ["lookup_key", LOOKUP_KEY],
  ]);
  priceId = price.id;
  console.log(`Made the product "Bridge Unlimited" and its price: $${MONTHLY_PRICE} a month.`);
}
console.log(`\nSTRIPE_PRICE_ID=${priceId}`);

if (webhookUrl) {
  const endpoints = (await call("GET", "/webhook_endpoints", [["limit", "100"]])).data as { url: string }[];
  if (endpoints.some((endpoint) => endpoint.url === webhookUrl)) {
    console.log(`\nA webhook for ${webhookUrl} is already there. Its secret is in the Stripe dashboard (Developers > Webhooks).`);
  } else {
    const made = await call("POST", "/webhook_endpoints", [["url", webhookUrl], ...EVENTS.map((event): [string, string] => ["enabled_events[]", event])]);
    console.log(`\nMade the webhook for ${webhookUrl}. Stripe shows this secret only now:\nSTRIPE_WEBHOOK_SECRET=${made.secret}`);
  }
} else {
  console.log("\nNo BILLING_WEBHOOK_URL: no webhook made. Locally, `stripe listen --forward-to localhost:4000/api/billing/webhook` prints the secret to use.");
}
console.log("\nIf the Manage button fails in live mode, open Stripe's dashboard > Settings > Billing > Customer portal and press Save once. Test mode needed nothing.");
