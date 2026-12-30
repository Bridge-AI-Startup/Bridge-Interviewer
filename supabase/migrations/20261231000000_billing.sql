-- One row per person who has started a spoken interview or opened a checkout.
-- Holds how many spoken interviews they have started (free accounts get a few,
-- then one a week) and their Stripe subscription, which lifts that limit.
create table billing (
  user_id text primary key,
  -- Spoken interviews ever started. Kept here, not counted from interviews,
  -- so deleting an interview doesn't give one back.
  spoken_started integer not null default 0,
  last_spoken_at timestamptz,
  -- last_spoken_at before the latest start, to undo a start that failed.
  prev_spoken_at timestamptz,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  -- Stripe's own word for the subscription: active, past_due, canceled and so on.
  subscription_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table billing enable row level security;
