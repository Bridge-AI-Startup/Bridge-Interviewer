-- Unlimited without paying, for the founders and anyone we choose to give it to.
-- Set by hand; Stripe's webhook never touches it. To give it to someone who has signed in:
--   insert into billing (user_id, comped) select user_id, true from profiles where email = '<their email>'
--   on conflict (user_id) do update set comped = true, updated_at = now();
alter table billing add column comped boolean not null default false;
