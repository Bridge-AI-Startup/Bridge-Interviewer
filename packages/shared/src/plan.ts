/** What the signed-in person's account allows, for the plan page and the screen before an interview. */
export interface PlanDto {
  plan: "free" | "paid";
  /** True when Unlimited was given to this account, not bought: there is nothing to pay or cancel. */
  comped: boolean;
  /** False when this server has no Stripe keys: nobody can subscribe. */
  billingAvailable: boolean;
  /** Dollars a month for the subscription. */
  monthlyPrice: number;
  /** True once they have a Stripe customer, so the billing portal can open. */
  canManage: boolean;
  spoken: {
    /** How many spoken interviews a free account starts with. */
    freeAtStart: number;
    /** Spoken interviews they have ever started. */
    started: number;
    /** Spoken interviews they can start right now. Null: no limit. */
    left: number | null;
    /** When a free account with none left gets its next one. */
    nextAt: string | null;
  };
}
