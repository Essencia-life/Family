-- Stripe subscriptions: the webhook (and the checkout return page) keep this row in step with the subscription.
alter table public.memberships
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text unique,
  -- Counts towards the first 111 early-bird seats.
  add column if not exists early_bird boolean not null default false;
